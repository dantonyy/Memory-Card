"use server";

import { revalidatePath } from "next/cache";
import { sincronizarIconesEmSegundoPlano } from "./icones-de-jogos";
import { prisma } from "./prisma";
import {
  COMECOS_DE_FRASE,
  EMOJIS_DE_SENTIMENTO,
  TAMANHO_DO_COMENTARIO,
  TAMANHO_DO_SENTIMENTO,
  type PedidoDeCompartilhar,
} from "./sentimentos";
import { obterSessao } from "./sessao";

// Lista fechada: o servidor só aceita estes valores, venha o que vier do navegador
const STATUS_VALIDOS = [
  "WANT_TO_PLAY",
  "PLAYING",
  "PAUSED",
  "COMPLETED",
  "DROPPED",
  "SHELVED",
] as const;

export type StatusBiblioteca = (typeof STATUS_VALIDOS)[number];

export type ResultadoStatus =
  | {
      ok: true;
      status: StatusBiblioteca;
      // Vem quando há uma atividade nova que a pessoa pode compartilhar
      compartilhar?: PedidoDeCompartilhar;
    }
  | { ok: false; erro: "login" | "invalido" };

export async function definirStatus(
  gameId: number,
  status: string,
): Promise<ResultadoStatus> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  const novo = STATUS_VALIDOS.find((valido) => valido === status);
  if (!novo || !Number.isInteger(gameId)) {
    return { ok: false, erro: "invalido" };
  }

  const jogo = await prisma.game.findUnique({
    where: { id: gameId },
    select: { id: true, title: true },
  });
  if (!jogo) return { ok: false, erro: "invalido" };

  const userId = sessao.user.id;
  const agora = new Date();

  const atividadeId = await prisma.$transaction(async (tx) => {
    const atual = await tx.libraryEntry.findUnique({
      where: { userId_gameId: { userId, gameId } },
    });

    // Clicou no status que já estava: nada a fazer
    if (atual?.status === novo) return null;

    if (!atual) {
      await tx.libraryEntry.create({
        data: {
          userId,
          gameId,
          status: novo,
          statusChangedAt: agora,
          startedAt: novo === "PLAYING" ? agora : null,
          finishedAt: novo === "COMPLETED" ? agora : null,
          timesCompleted: novo === "COMPLETED" ? 1 : 0,
        },
      });
    } else {
      await tx.libraryEntry.update({
        where: { id: atual.id },
        data: {
          status: novo,
          statusChangedAt: agora,
          startedAt: novo === "PLAYING" && !atual.startedAt ? agora : undefined,
          finishedAt: novo === "COMPLETED" ? agora : undefined,
          timesCompleted:
            novo === "COMPLETED" && atual.timesCompleted === 0 ? 1 : undefined,
        },
      });
    }

    // Nasce privada: só vai para os outros se a pessoa tocar em Compartilhar.
    // Trocas repetidas são agrupadas na hora de exibir, sem apagar nada.
    const atividade = await tx.activity.create({
      data: {
        actorId: userId,
        type: atual ? "STATUS_CHANGED" : "LIBRARY_ADDED",
        gameId,
        status: novo,
        isPublic: false,
      },
      select: { id: true },
    });
    return atividade.id;
  });

  // Jogo novo na biblioteca de alguém: busca os ícones dele em segundo plano (se ainda não tiver)
  sincronizarIconesEmSegundoPlano([gameId]);

  // Descarta as cópias guardadas no navegador (Biblioteca, Início...) para mostrarem o novo status
  revalidatePath("/", "layout");

  // Quem desligou "Mostrar minha atividade" não precisa ser perguntado
  const pessoa = await prisma.user.findUnique({
    where: { id: userId },
    select: { activityPublic: true },
  });

  return {
    ok: true,
    status: novo,
    compartilhar:
      atividadeId
        ? {
            atividadeId,
            jogo: jogo.title,
            status: novo,
            podeCompartilhar: pessoa?.activityPublic ?? false,
          }
        : undefined,
  };
}

export type ResultadoNota =
  | { ok: true; nota: number | null }
  | { ok: false; erro: "login" | "invalido" | "sem-entrada" };

// Enquanto a pessoa ajusta a nota (4 -> 4,5 -> 5), vale um evento só no feed:
// um RATED do mesmo jogo dentro desta janela é atualizado, não duplicado.
const JANELA_DA_NOTA_MS = 60 * 60 * 1000;

// A nota é guardada de 0 a 100: cada estrela vale 20 e cada meia estrela, 10.
// null limpa a nota. Só dá para avaliar um jogo que já está na biblioteca.
export async function definirNota(
  gameId: number,
  nota: number | null,
): Promise<ResultadoNota> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  const notaValida =
    nota === null ||
    (typeof nota === "number" &&
      Number.isInteger(nota) &&
      nota >= 10 &&
      nota <= 100 &&
      nota % 10 === 0);
  if (!notaValida || !Number.isInteger(gameId)) {
    return { ok: false, erro: "invalido" };
  }

  const userId = sessao.user.id;

  const resultado = await prisma.$transaction(async (tx) => {
    const entrada = await tx.libraryEntry.findUnique({
      where: { userId_gameId: { userId, gameId } },
      select: { id: true, rating: true },
    });
    if (!entrada) return "sem-entrada" as const;

    // Mesma nota de antes: nada mudou, nada a registrar
    if (entrada.rating === nota) return "ok" as const;

    await tx.libraryEntry.update({
      where: { id: entrada.id },
      data: { rating: nota },
    });

    // Acabou de compartilhar este jogo: a nota entra na mesma publicação
    await tx.activity.updateMany({
      where: {
        actorId: userId,
        gameId,
        isPublic: true,
        type: { in: ["LIBRARY_ADDED", "STATUS_CHANGED"] },
        createdAt: { gte: new Date(Date.now() - JANELA_DA_NOTA_MS) },
      },
      data: { rating: nota },
    });

    const desde = new Date(Date.now() - JANELA_DA_NOTA_MS);
    const recente = await tx.activity.findFirst({
      where: {
        actorId: userId,
        gameId,
        type: "RATED",
        createdAt: { gte: desde },
      },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (nota === null) {
      // Limpou a nota logo depois de dar: o evento some
      if (recente) {
        await tx.activity.deleteMany({
          where: {
            actorId: userId,
            gameId,
            type: "RATED",
            createdAt: { gte: desde },
          },
        });
      }
    } else if (recente) {
      await tx.activity.update({
        where: { id: recente.id },
        data: { rating: nota, createdAt: new Date() },
      });
    } else {
      await tx.activity.create({
        data: {
          actorId: userId,
          type: "RATED",
          gameId,
          rating: nota,
          isPublic: false,
        },
      });
    }

    return "ok" as const;
  });

  if (resultado === "sem-entrada") return { ok: false, erro: "sem-entrada" };

  revalidatePath("/", "layout");

  return { ok: true, nota };
}

export type ResultadoHoras =
  | { ok: true; minutos: number }
  | { ok: false; erro: "login" | "invalido" | "sem-entrada" };

// Teto de 99.999 horas, só para barrar valores absurdos
const MINUTOS_MAXIMOS = 99_999 * 60;

// Horas jogadas, em minutos. Quem digita passa a ser a fonte (MANUAL):
// a importação da Steam não sobrescreve o que a pessoa escreveu.
export async function definirHoras(
  gameId: number,
  minutos: number,
  estimativa: boolean,
): Promise<ResultadoHoras> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  const horasValidas =
    typeof minutos === "number" &&
    Number.isInteger(minutos) &&
    minutos >= 0 &&
    minutos <= MINUTOS_MAXIMOS;
  if (
    !horasValidas ||
    typeof estimativa !== "boolean" ||
    !Number.isInteger(gameId)
  ) {
    return { ok: false, erro: "invalido" };
  }

  const { count } = await prisma.libraryEntry.updateMany({
    where: { userId: sessao.user.id, gameId },
    data: {
      minutesPlayed: minutos,
      playtimeSource: "MANUAL",
      playtimeIsEstimate: estimativa,
    },
  });
  if (count === 0) return { ok: false, erro: "sem-entrada" };

  revalidatePath("/", "layout");

  return { ok: true, minutos };
}

export type ResultadoRemover =
  | { ok: true }
  | { ok: false; erro: "login" | "invalido" };

// Tira o jogo da biblioteca e apaga o que dependia dele: nota e horas (vão junto
// com a entrada), as atividades desse jogo e o lugar na vitrine.
export async function removerDaBiblioteca(
  gameId: number,
): Promise<ResultadoRemover> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };
  if (!Number.isInteger(gameId)) return { ok: false, erro: "invalido" };

  const userId = sessao.user.id;

  await prisma.$transaction(async (tx) => {
    // Sempre filtrando por userId: ninguém remove nada de outra pessoa
    const { count } = await tx.libraryEntry.deleteMany({
      where: { userId, gameId },
    });
    if (count === 0) return;

    await tx.activity.deleteMany({ where: { actorId: userId, gameId } });
    await tx.favoriteGame.deleteMany({ where: { userId, gameId } });

    // Lembra a remoção, para a importação da Steam respeitar
    const pessoa = await tx.user.findUnique({
      where: { id: userId },
      select: { removedGameIds: true },
    });
    if (pessoa && !pessoa.removedGameIds.includes(gameId)) {
      await tx.user.update({
        where: { id: userId },
        data: { removedGameIds: { push: gameId } },
      });
    }
  });

  revalidatePath("/", "layout");

  return { ok: true };
}

export type DadosDoCompartilhamento = {
  // Falso em "Só salvar": guarda a data e continua privada
  compartilhar: boolean;
  // "AAAA-MM-DD" ou vazio
  quando: string;
  comeco: string;
  emoji: string;
  sentimento: string;
  comentario: string;
};

// Meio-dia em UTC, para a data não mudar de dia conforme o fuso
function lerData(valor: unknown): Date | null | "invalida" {
  if (typeof valor !== "string" || valor === "") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return "invalida";

  const data = new Date(`${valor}T12:00:00Z`);
  const amanha = Date.now() + 24 * 60 * 60 * 1000;
  const valida =
    !Number.isNaN(data.getTime()) &&
    data.toISOString().startsWith(valor) &&
    data.getUTCFullYear() >= 1970 &&
    data.getTime() <= amanha;
  return valida ? data : "invalida";
}

export async function salvarAtividade(
  atividadeId: number,
  dados: DadosDoCompartilhamento,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao || !Number.isInteger(atividadeId)) return { ok: false };

  const userId = sessao.user.id;
  const texto = (valor: unknown) =>
    typeof valor === "string" ? valor.trim() : "";
  const sentimento = texto(dados?.sentimento);
  const comentario = texto(dados?.comentario);
  const quando = lerData(dados?.quando);
  if (
    quando === "invalida" ||
    sentimento.length > TAMANHO_DO_SENTIMENTO ||
    comentario.length > TAMANHO_DO_COMENTARIO
  ) {
    return { ok: false };
  }
  const emoji = EMOJIS_DE_SENTIMENTO.find((e) => e === dados.emoji) ?? null;
  const comeco = COMECOS_DE_FRASE.find((f) => f === dados.comeco) ?? null;

  // Só atividades da própria pessoa
  const atividade = await prisma.activity.findFirst({
    where: {
      id: atividadeId,
      actorId: userId,
      type: { in: ["LIBRARY_ADDED", "STATUS_CHANGED"] },
    },
    select: { gameId: true, status: true },
  });
  if (!atividade?.gameId) return { ok: false };

  const chave = { userId_gameId: { userId, gameId: atividade.gameId } };
  const entrada = await prisma.libraryEntry.findUnique({
    where: chave,
    select: { rating: true },
  });

  if (quando) {
    await prisma.activity.update({
      where: { id: atividadeId },
      data: { happenedAt: quando },
    });
    // A data também vale para a biblioteca
    if (
      entrada &&
      (atividade.status === "PLAYING" || atividade.status === "COMPLETED")
    ) {
      await prisma.libraryEntry.update({
        where: chave,
        data:
          atividade.status === "PLAYING"
            ? { startedAt: quando }
            : { finishedAt: quando },
      });
    }
  }

  if (dados.compartilhar === true) {
    await prisma.activity.update({
      where: { id: atividadeId },
      data: {
        isPublic: true,
        rating: entrada?.rating ?? null,
        feelingEmoji: emoji,
        feelingPrefix: sentimento ? comeco : null,
        feelingText: sentimento || null,
        comment: comentario || null,
      },
    });
  }

  revalidatePath("/", "layout");

  return { ok: true };
}
