// Importação do histórico gacha pelo comando do PowerShell (Genshin, Honkai: Star Rail,
// Zenless Zone Zero e Wuthering Waves).
//
// Fluxo: o site cria uma sessão com um código de uso único -> a pessoa roda o
// comando -> o script envia o link do jogo com esse código -> o servidor baixa o
// histórico e grava. O código só existe no comando mostrado na tela: no banco fica
// o hash. O link com a chave do jogo nunca é gravado.

import { createHash, randomBytes } from "node:crypto";
import {
  buscarHistorico,
  type ErroDoHistorico,
  type ProgressoDoHistorico,
} from "./hoyo-historico";
import { lerLinkDoHistorico } from "./hoyo-link";
import { prisma } from "./prisma";
import type { PullImportado } from "./uigf";
import { buscarHistoricoDoWuwa, fusoDoServidor } from "./wuwa-historico";
import { lerLinkDoWuwa } from "./wuwa-link";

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
  if (
    conta.game !== "GENSHIN" &&
    conta.game !== "HSR" &&
    conta.game !== "ZZZ" &&
    conta.game !== "WUWA"
  ) {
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

// O paimon.moe não traz o id dos desejos: o importador dele cria um id sintético
// (termina em 9xxxxxxxx), que nunca é igual ao do jogo. Por isso, o período que o
// jogo também informa ficaria em dobro. Aqui saem essas cópias: em cada banner,
// os sintéticos a partir do primeiro desejo confirmado pelo jogo. O que é mais
// antigo fica, porque só existe no arquivo. Devolve quantos foram apagados.
function apagarCopiasDoPaimon(accountId: number) {
  return prisma.$executeRaw`
    DELETE FROM gacha_pulls AS copia
    WHERE copia."accountId" = ${accountId}
      AND copia."verified" = false
      AND copia."recordId" % 1000000000 >= 900000000
      AND copia."pulledAt" >= (
        SELECT MIN(jogo."pulledAt")
        FROM gacha_pulls AS jogo
        WHERE jogo."accountId" = copia."accountId"
          AND jogo."bannerType" = copia."bannerType"
          AND jogo."verified" = true
      )
  `;
}

async function falhar(sessaoId: string, erro: ErroDaImportacao) {
  await prisma.gachaImportSession.update({
    where: { id: sessaoId },
    data: { status: "FAILED", errorCode: erro },
  });
}

// Grava o andamento na sessão, no máximo uma vez por segundo
function criarRelatorDeProgresso(sessaoId: string) {
  let ultimaGravacao = 0;
  return (progresso: ProgressoDoHistorico) => {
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
        where: { id: sessaoId },
        data: {
          currentBanner: progresso.banner,
          pagesRead: progresso.paginas,
          pullsRead: progresso.pulls,
        },
      })
      .catch(() => {});
  };
}

// Baixa o histórico e grava. Nunca lança erro: tudo vira FAILED na sessão.
export async function executarImportacao(
  sessao: SessaoReivindicada,
  link: unknown,
): Promise<void> {
  try {
    const jogo =
      sessao.game === "GENSHIN" ||
      sessao.game === "HSR" ||
      sessao.game === "ZZZ" ||
      sessao.game === "WUWA"
        ? sessao.game
        : null;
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
            select: { id: true, uid: true, region: true },
          });
    if (!conta) return await falhar(sessao.id, "erro-interno");

    const aoProgredir = criarRelatorDeProgresso(sessao.id);
    let pulls: PullImportado[];

    if (jogo === "WUWA") {
      const parametros = lerLinkDoWuwa(link);
      if (!parametros) return await falhar(sessao.id, "link-invalido");
      // Confere o UID antes de consultar a Kuro Games
      if (parametros.playerId !== conta.uid) {
        return await falhar(sessao.id, "uid-diferente");
      }
      // O horário do histórico é o do servidor da conta: sem o servidor, as datas
      // ficariam erradas (o cartão da conta precisa ter America, Europe, Asia, HMT ou SEA)
      const fuso = fusoDoServidor(conta.region);
      if (fuso === null) {
        return await falhar(sessao.id, "servidor-desconhecido");
      }

      await prisma.gachaImportSession.update({
        where: { id: sessao.id },
        data: { status: "FETCHING" },
      });

      // A API devolve o histórico inteiro a cada consulta; os ids são estáveis
      // (veja wuwa-historico.ts), então o skipDuplicates abaixo ignora o que já existe
      const resultado = await buscarHistoricoDoWuwa(
        parametros,
        fuso,
        aoProgredir,
      );
      if (!resultado.ok) return await falhar(sessao.id, resultado.erro);
      pulls = resultado.pulls;
    } else {
      const parametros = lerLinkDoHistorico(link, jogo);
      if (!parametros) return await falhar(sessao.id, "link-invalido");

      await prisma.gachaImportSession.update({
        where: { id: sessao.id },
        data: { status: "FETCHING" },
      });

      // Os ids dos desejos crescem com o tempo: só precisa baixar o que for mais novo
      // que o maior id já CONFIRMADO pelo jogo em cada banner (um banner que passou a
      // ser lido depois ainda precisa do histórico antigo). Desejos vindos de arquivo
      // não contam, para a importação direta poder confirmá-los.
      const maisNovos = await prisma.gachaPull.groupBy({
        by: ["bannerType"],
        where: { accountId: conta.id, verified: true },
        _max: { recordId: true },
      });

      const resultado = await buscarHistorico(
        jogo,
        parametros,
        aoProgredir,
        new Map(
          maisNovos.flatMap((linha) =>
            linha._max.recordId === null
              ? []
              : [[linha.bannerType, linha._max.recordId] as const],
          ),
        ),
      );

      if (!resultado.ok) return await falhar(sessao.id, resultado.erro);
      if (resultado.conta.uid !== conta.uid) {
        return await falhar(sessao.id, "uid-diferente");
      }
      pulls = resultado.conta.pulls;
    }

    await prisma.gachaImportSession.update({
      where: { id: sessao.id },
      data: { status: "SAVING", pullsRead: pulls.length },
    });

    const antes = await prisma.gachaPull.count({
      where: { accountId: conta.id },
    });

    // Um desejo que já existia vindo de arquivo é trocado pelo que o jogo informa,
    // já confirmado. skipDuplicates + @@unique([accountId, recordId]): não duplica.
    for (let inicio = 0; inicio < pulls.length; inicio += TAMANHO_DO_LOTE) {
      const lote = pulls.slice(inicio, inicio + TAMANHO_DO_LOTE);
      await prisma.$transaction([
        prisma.gachaPull.deleteMany({
          where: {
            accountId: conta.id,
            verified: false,
            recordId: { in: lote.map((pull) => pull.recordId) },
          },
        }),
        prisma.gachaPull.createMany({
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
            verified: true,
          })),
          skipDuplicates: true,
        }),
      ]);
    }

    // Roda mesmo sem desejo novo: assim conserta contas que já estavam em dobro.
    // O Wuthering Waves não tem importação por arquivo, então não há cópias a apagar.
    const copiasApagadas =
      jogo === "WUWA" ? 0 : await apagarCopiasDoPaimon(conta.id);

    const total = await prisma.gachaPull.count({
      where: { accountId: conta.id },
    });
    // As cópias apagadas contavam em "antes", então voltam para a conta
    const novos = total + copiasApagadas - antes;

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
