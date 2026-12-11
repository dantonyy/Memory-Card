// Importação do histórico gacha pelo comando do PowerShell (Genshin e Honkai: Star Rail).
//
// Fluxo: o site cria uma sessão com um código de uso único -> a pessoa roda o
// comando -> o script envia o link do jogo com esse código -> o servidor baixa o
// histórico e grava. O código só existe no comando mostrado na tela: no banco fica
// o hash. O link com a chave do jogo nunca é gravado.

import { createHash, randomBytes } from "node:crypto";
import { buscarHistorico, type ErroDoHistorico } from "./hoyo-historico";
import { lerLinkDoHistorico, type JogoHoyo } from "./hoyo-link";
import { prisma } from "./prisma";

const VALIDADE_DO_CODIGO_MS = 15 * 60 * 1000;
const MAXIMO_DE_SESSOES_POR_HORA = 10;
const TAMANHO_DO_LOTE = 1000;
const INTERVALO_DO_PROGRESSO_MS = 1000;
const UM_DIA_MS = 24 * 60 * 60 * 1000;

export type ErroDaImportacao =
  | ErroDoHistorico
  | "link-invalido"
  | "uid-diferente"
  | "erro-interno";

export type ResultadoDaSessao =
  | { ok: true; sessaoId: string; codigo: string; expiraEm: Date }
  | {
      ok: false;
      erro: "conta-nao-encontrada" | "jogo-nao-suportado" | "limite";
    };

export type SessaoReivindicada = {
  id: string;
  userId: string;
  accountId: number | null;
  game: string;
};

// O código é aleatório e longo (192 bits): um SHA-256 simples basta para guardá-lo
export function hashDoCodigo(codigo: string): string {
  return createHash("sha256").update(codigo).digest("hex");
}

// 24 bytes em base64url = exatamente 32 caracteres de [A-Za-z0-9_-]
export function codigoParecido(texto: unknown): texto is string {
  return typeof texto === "string" && /^[A-Za-z0-9_-]{32}$/.test(texto);
}

export async function criarSessaoDeImportacao(
  userId: string,
  accountId: number,
): Promise<ResultadoDaSessao> {
  const conta = await prisma.gachaAccount.findFirst({
    where: { id: accountId, userId },
    select: { id: true, game: true },
  });
  if (!conta) return { ok: false, erro: "conta-nao-encontrada" };
  if (conta.game !== "GENSHIN" && conta.game !== "HSR") {
    return { ok: false, erro: "jogo-nao-suportado" };
  }

  const agora = Date.now();

  // Limpeza: sessões velhas (mais de 1 dia depois de vencer) saem do banco
  await prisma.gachaImportSession.deleteMany({
    where: { userId, expiresAt: { lt: new Date(agora - UM_DIA_MS) } },
  });

  const naUltimaHora = await prisma.gachaImportSession.count({
    where: { userId, createdAt: { gt: new Date(agora - 60 * 60 * 1000) } },
  });
  if (naUltimaHora >= MAXIMO_DE_SESSOES_POR_HORA) {
    return { ok: false, erro: "limite" };
  }

  const codigo = randomBytes(24).toString("base64url");
  const expiraEm = new Date(agora + VALIDADE_DO_CODIGO_MS);
  const sessao = await prisma.gachaImportSession.create({
    data: {
      userId,
      game: conta.game,
      accountId: conta.id,
      codeHash: hashDoCodigo(codigo),
      expiresAt: expiraEm,
    },
    select: { id: true },
  });

  return { ok: true, sessaoId: sessao.id, codigo, expiraEm };
}

// Usa o código UMA vez: só passa se a sessão está esperando e não venceu.
// O updateMany com condição é atômico no banco: dois envios ao mesmo tempo
// nunca passam os dois.
export async function reivindicarSessao(
  codigo: unknown,
): Promise<SessaoReivindicada | null> {
  if (!codigoParecido(codigo)) return null;
  const codeHash = hashDoCodigo(codigo);

  const { count } = await prisma.gachaImportSession.updateMany({
    where: { codeHash, status: "WAITING", expiresAt: { gt: new Date() } },
    data: { status: "RECEIVED" },
  });
  if (count !== 1) return null;

  return prisma.gachaImportSession.findUnique({
    where: { codeHash },
    select: { id: true, userId: true, accountId: true, game: true },
  });
}

async function falhar(sessaoId: string, erro: ErroDaImportacao) {
  await prisma.gachaImportSession.update({
    where: { id: sessaoId },
    data: { status: "FAILED", errorCode: erro },
  });
}

// Baixa o histórico e grava. Nunca lança erro: tudo vira FAILED na sessão.
export async function executarImportacao(
  sessao: SessaoReivindicada,
  link: unknown,
): Promise<void> {
  try {
    const jogo: JogoHoyo | null =
      sessao.game === "GENSHIN" || sessao.game === "HSR" ? sessao.game : null;
    if (!jogo) return await falhar(sessao.id, "erro-interno");

    const conta =
      sessao.accountId === null
        ? null
        : await prisma.gachaAccount.findFirst({
            where: {
              id: sessao.accountId,
              userId: sessao.userId,
              game: jogo,
            },
            select: { id: true, uid: true },
          });
    if (!conta) return await falhar(sessao.id, "erro-interno");

    const parametros = lerLinkDoHistorico(link, jogo);
    if (!parametros) return await falhar(sessao.id, "link-invalido");

    await prisma.gachaImportSession.update({
      where: { id: sessao.id },
      data: { status: "FETCHING" },
    });

    // Os ids dos desejos crescem com o tempo: só o que for mais novo que o maior
    // id já salvo precisa ser baixado (a primeira importação baixa tudo)
    const maisNovo = await prisma.gachaPull.aggregate({
      where: { accountId: conta.id },
      _max: { recordId: true },
    });

    let ultimaGravacao = 0;
    const resultado = await buscarHistorico(
      jogo,
      parametros,
      (progresso) => {
        const agora = Date.now();
        if (
          !progresso.concluido &&
          agora - ultimaGravacao < INTERVALO_DO_PROGRESSO_MS
        ) {
          return;
        }
        ultimaGravacao = agora;
        // Sem await de propósito (o callback é síncrono); falha de gravação aqui é inofensiva
        prisma.gachaImportSession
          .update({
            where: { id: sessao.id },
            data: {
              currentBanner: progresso.banner,
              pagesRead: progresso.paginas,
              pullsRead: progresso.pulls,
            },
          })
          .catch(() => {});
      },
      maisNovo._max.recordId,
    );

    if (!resultado.ok) return await falhar(sessao.id, resultado.erro);
    if (resultado.conta.uid !== conta.uid) {
      return await falhar(sessao.id, "uid-diferente");
    }

    await prisma.gachaImportSession.update({
      where: { id: sessao.id },
      data: { status: "SAVING", pullsRead: resultado.conta.pulls.length },
    });

    // skipDuplicates + @@unique([accountId, recordId]): importar de novo não duplica
    const pulls = resultado.conta.pulls;
    let novos = 0;
    for (let inicio = 0; inicio < pulls.length; inicio += TAMANHO_DO_LOTE) {
      const lote = pulls.slice(inicio, inicio + TAMANHO_DO_LOTE);
      const gravados = await prisma.gachaPull.createMany({
        data: lote.map((pull) => ({
          accountId: conta.id,
          recordId: pull.recordId,
          bannerType: pull.bannerType,
          bannerId: pull.bannerId ?? null,
          itemId: pull.itemId,
          name: pull.name,
          itemType: pull.itemType,
          rarity: pull.rarity,
          pulledAt: pull.pulledAt,
        })),
        skipDuplicates: true,
      });
      novos += gravados.count;
    }

    const total = await prisma.gachaPull.count({
      where: { accountId: conta.id },
    });

    await prisma.gachaAccount.update({
      where: { id: conta.id },
      data: { historyImportedAt: new Date() },
    });
    await prisma.gachaImportSession.update({
      where: { id: sessao.id },
      data: {
        status: "DONE",
        pullsNew: novos,
        // "Já salvos": tudo o que a conta tinha antes desta importação
        pullsKnown: total - novos,
        currentBanner: null,
      },
    });
  } catch {
    // Sem detalhes de propósito: qualquer erro de rede poderia conter a URL com a chave
    await falhar(sessao.id, "erro-interno").catch(() => {});
  }
}
