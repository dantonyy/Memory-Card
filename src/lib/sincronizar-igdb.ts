import { consultarIgdb } from "./igdb";
import { FILTRO_RELEVANTES } from "./igdb-config";
import {
  buscarPaginaDeAtualizados,
  buscarTempos,
  salvarJogo,
} from "./importar-jogo";
import { prisma } from "./prisma";
import { salvarLoteDeJogos } from "./salvar-lote-de-jogos";
import { gravarEstado, lerEstado } from "./sync-state";

const CHAVE_ULTIMO_INICIO = "atualizacao.ultimo_inicio";
const SOBREPOSICAO_MS = 24 * 60 * 60 * 1000;
const TAMANHO_DA_PAGINA = 500;

export interface ResumoDaAtualizacao {
  desde: Date;
  jogosAtualizados: number;
  temposAlterados: number;
  falhas: number[];
}

async function pontoDePartida(): Promise<Date> {
  const salvo = await lerEstado(CHAVE_ULTIMO_INICIO);
  if (salvo) {
    return new Date(salvo);
  }

  const maisRecente = await prisma.game.aggregate({
    _max: { igdbUpdatedAt: true },
  });
  const data = maisRecente._max.igdbUpdatedAt;
  if (!data) {
    throw new Error("Banco vazio: rode antes a importação completa.");
  }
  return data;
}

export async function atualizarJogos(
  opcoes: { desde?: Date } = {},
): Promise<ResumoDaAtualizacao> {
  const inicioDaExecucao = new Date();
  const base = opcoes.desde ?? (await pontoDePartida());
  const desde = new Date(base.getTime() - SOBREPOSICAO_MS);
  const desdeSegundos = Math.floor(desde.getTime() / 1000);

  // Fase 1: jogos alterados no IGDB
  let jogosAtualizados = 0;
  const falhas: number[] = [];
  let ultimoId = 0;

  for (;;) {
    const pagina = await buscarPaginaDeAtualizados(
      FILTRO_RELEVANTES,
      desdeSegundos,
      ultimoId,
      TAMANHO_DA_PAGINA,
    );
    if (pagina.length === 0) {
      break;
    }

    const tempos = await buscarTempos(pagina.map((jogo) => jogo.id));

    for (const jogo of pagina) {
      try {
        await salvarJogo(jogo, tempos.get(jogo.id));
        jogosAtualizados++;
      } catch (erro) {
        falhas.push(jogo.id);
        console.error(
          `Falha no jogo ${jogo.id} (${jogo.name}):`,
          erro instanceof Error ? erro.message : erro,
        );
      }
    }

    ultimoId = pagina[pagina.length - 1].id;
  }

  // Fase 2: tempos para zerar de todos os jogos, gravando só o que mudou
  let temposAlterados = 0;
  let aposIgdbId = 0;

  for (;;) {
    const jogos = await prisma.game.findMany({
      where: { igdbId: { gt: aposIgdbId } },
      orderBy: { igdbId: "asc" },
      take: TAMANHO_DA_PAGINA,
      select: {
        id: true,
        igdbId: true,
        timeToBeatHastily: true,
        timeToBeatNormally: true,
        timeToBeatCompletely: true,
        timeToBeatCount: true,
      },
    });
    if (jogos.length === 0) {
      break;
    }

    const tempos = await buscarTempos(jogos.map((jogo) => jogo.igdbId));

    for (const jogo of jogos) {
      const tempo = tempos.get(jogo.igdbId);
      if (!tempo) {
        continue; // sem dado novo: não apagamos o que já temos
      }

      const novo = {
        timeToBeatHastily: tempo.hastily ?? null,
        timeToBeatNormally: tempo.normally ?? null,
        timeToBeatCompletely: tempo.completely ?? null,
        timeToBeatCount: tempo.count ?? null,
      };

      const mudou =
        novo.timeToBeatHastily !== jogo.timeToBeatHastily ||
        novo.timeToBeatNormally !== jogo.timeToBeatNormally ||
        novo.timeToBeatCompletely !== jogo.timeToBeatCompletely ||
        novo.timeToBeatCount !== jogo.timeToBeatCount;

      if (mudou) {
        await prisma.game.update({ where: { id: jogo.id }, data: novo });
        temposAlterados++;
      }
    }

    aposIgdbId = jogos[jogos.length - 1].igdbId;
  }

  // Só avança o ponto de partida se tudo deu certo e não foi um teste manual
  if (falhas.length === 0 && !opcoes.desde) {
    await gravarEstado(CHAVE_ULTIMO_INICIO, inicioDaExecucao.toISOString());
  }

  return { desde, jogosAtualizados, temposAlterados, falhas };
}

// --- Atualização em lotes (botão da página /admin) ---------------------------
// Um pedido ao site tem tempo máximo para responder, então o botão atualiza um
// lote por vez. O progresso fica no banco: se a página for fechada, continua depois.
// Os tempos para zerar só são revistos para os jogos alterados; a revisão de todo
// o catálogo continua no script scripts/igdb-atualizar.ts.

const CHAVE_PROGRESSO = "atualizacao.admin_progresso";
const TAMANHO_DO_LOTE = 300;

export interface ProgressoDaAtualizacao {
  // Jogos já conferidos e, entre eles, os que mudaram de fato
  atualizados: number;
  alterados: number;
  total: number;
  falhas: number;
  terminou: boolean;
}

type ProgressoSalvo = {
  inicio: string;
  desde: string;
  aposId: number;
  atualizados: number;
  alterados?: number;
  total: number;
  falhas: number;
};

async function comecarAtualizacao(): Promise<ProgressoSalvo> {
  const inicio = new Date();
  const base = await pontoDePartida();
  const desde = new Date(base.getTime() - SOBREPOSICAO_MS);
  const { count } = await consultarIgdb<{ count: number }>(
    "games/count",
    `where updated_at > ${Math.floor(desde.getTime() / 1000)} & ${FILTRO_RELEVANTES};`,
  );
  return {
    inicio: inicio.toISOString(),
    desde: desde.toISOString(),
    aposId: 0,
    atualizados: 0,
    total: count,
    falhas: 0,
  };
}

export async function atualizarLoteDeJogos(): Promise<ProgressoDaAtualizacao> {
  const salvo = await lerEstado(CHAVE_PROGRESSO);
  const progresso = salvo
    ? (JSON.parse(salvo) as ProgressoSalvo)
    : await comecarAtualizacao();

  const pagina = await buscarPaginaDeAtualizados(
    FILTRO_RELEVANTES,
    Math.floor(new Date(progresso.desde).getTime() / 1000),
    progresso.aposId,
    TAMANHO_DO_LOTE,
  );

  if (pagina.length > 0) {
    const tempos = await buscarTempos(pagina.map((jogo) => jogo.id));
    const resultado = await salvarLoteDeJogos(pagina, tempos);
    progresso.atualizados += pagina.length - resultado.falhas;
    progresso.alterados = (progresso.alterados ?? 0) + resultado.alterados;
    progresso.falhas += resultado.falhas;
    progresso.aposId = pagina[pagina.length - 1].id;
  }

  const terminou = pagina.length < TAMANHO_DO_LOTE;
  if (terminou) {
    // Com falhas, o ponto de partida não avança e a próxima vez tenta de novo
    if (progresso.falhas === 0) {
      await gravarEstado(CHAVE_ULTIMO_INICIO, progresso.inicio);
    }
    await gravarEstado(CHAVE_PROGRESSO, "");
  } else {
    await gravarEstado(CHAVE_PROGRESSO, JSON.stringify(progresso));
  }

  const { atualizados, alterados = 0, total, falhas } = progresso;
  return { atualizados, alterados, total, falhas, terminou };
}
