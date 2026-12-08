"use server";

import { revalidatePath } from "next/cache";
import { consultarEnka, type ErroDoEnka } from "./enka";
import {
  INTERVALO_MINIMO_MS,
  ehJogoEnka,
  lerJogoGacha,
  uidValido,
} from "./gacha";
import { buscarJogosGachaDaBiblioteca } from "./gacha-jogos";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

// Uma pessoa pode ter um UID por servidor (América, Europa, Ásia...)
const MAXIMO_DE_CONTAS_POR_JOGO = 3;

export type ResultadoGacha =
  | { ok: true }
  | {
      ok: false;
      erro:
        | "login"
        | "invalido"
        | "fora-da-biblioteca"
        | "ja-vinculada"
        | "limite-de-contas"
        | "nao-encontrada"
        | "espere"
        | ErroDoEnka;
      // só no "espere": quanto falta (em ms) para poder atualizar de novo
      faltaMs?: number;
    };

// Liga uma conta de Genshin, Honkai: Star Rail ou Zenless Zone Zero pelo UID.
// Os dados vêm do Enka.Network; o UID é informado pela pessoa (não verificado).
export async function vincularContaEnka(
  jogoTexto: string,
  uidTexto: string,
): Promise<ResultadoGacha> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  // Tudo que vem do navegador é conferido de novo aqui
  if (typeof jogoTexto !== "string" || typeof uidTexto !== "string") {
    return { ok: false, erro: "invalido" };
  }
  const jogo = lerJogoGacha(jogoTexto);
  const uid = uidTexto.trim();
  if (!jogo || !ehJogoEnka(jogo) || !uidValido(uid)) {
    return { ok: false, erro: "invalido" };
  }

  const userId = sessao.user.id;

  // Só quem tem o jogo na biblioteca pode vincular a conta dele
  const jogosDaBiblioteca = await buscarJogosGachaDaBiblioteca(userId);
  if (!jogosDaBiblioteca.includes(jogo)) {
    return { ok: false, erro: "fora-da-biblioteca" };
  }

  const jaExiste = await prisma.gachaAccount.findUnique({
    where: { userId_game_uid: { userId, game: jogo, uid } },
    select: { id: true },
  });
  if (jaExiste) return { ok: false, erro: "ja-vinculada" };

  const quantas = await prisma.gachaAccount.count({
    where: { userId, game: jogo },
  });
  if (quantas >= MAXIMO_DE_CONTAS_POR_JOGO) {
    return { ok: false, erro: "limite-de-contas" };
  }

  const resultado = await consultarEnka(jogo, uid);
  if (!resultado.ok) return { ok: false, erro: resultado.erro };

  const { perfil } = resultado;
  // skipDuplicates: se dois cliques chegarem juntos, o segundo não grava
  const criadas = await prisma.gachaAccount.createMany({
    data: [
      {
        userId,
        game: jogo,
        uid,
        source: "ENKA",
        region: perfil.region,
        nickname: perfil.nickname,
        level: perfil.level,
        details: perfil.details,
        fetchedAt: new Date(),
      },
    ],
    skipDuplicates: true,
  });
  if (criadas.count === 0) return { ok: false, erro: "ja-vinculada" };

  revalidatePath("/", "layout");
  return { ok: true };
}

// Consulta o Enka de novo e atualiza o cartão (no máximo 1 vez por hora).
export async function atualizarContaEnka(id: number): Promise<ResultadoGacha> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };
  if (typeof id !== "number" || !Number.isInteger(id)) {
    return { ok: false, erro: "invalido" };
  }

  const conta = await prisma.gachaAccount.findFirst({
    where: { id, userId: sessao.user.id },
  });
  if (!conta) return { ok: false, erro: "nao-encontrada" };

  const jogo = lerJogoGacha(conta.game);
  if (conta.source !== "ENKA" || !jogo || !ehJogoEnka(jogo)) {
    return { ok: false, erro: "invalido" };
  }

  if (conta.fetchedAt) {
    const faltaMs =
      conta.fetchedAt.getTime() + INTERVALO_MINIMO_MS - Date.now();
    if (faltaMs > 0) return { ok: false, erro: "espere", faltaMs };
  }

  const resultado = await consultarEnka(jogo, conta.uid);
  if (!resultado.ok) return { ok: false, erro: resultado.erro };

  const { perfil } = resultado;
  await prisma.gachaAccount.update({
    where: { id: conta.id },
    data: {
      region: perfil.region,
      nickname: perfil.nickname,
      level: perfil.level,
      details: perfil.details,
      fetchedAt: new Date(),
    },
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

// Desvincula (apaga) uma conta da própria pessoa.
export async function removerContaGacha(id: number): Promise<ResultadoGacha> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };
  if (typeof id !== "number" || !Number.isInteger(id)) {
    return { ok: false, erro: "invalido" };
  }

  // O userId no where impede apagar a conta de outra pessoa
  const apagadas = await prisma.gachaAccount.deleteMany({
    where: { id, userId: sessao.user.id },
  });
  if (apagadas.count === 0) return { ok: false, erro: "nao-encontrada" };

  revalidatePath("/", "layout");
  return { ok: true };
}

// Cartão preenchido à mão, para jogos sem consulta pública por UID
// (como o Wuthering Waves). Salvar de novo o mesmo UID edita o cartão.
export async function salvarContaManual(
  jogoTexto: string,
  uidTexto: string,
  servidor: string,
  apelido: string,
  nivel: number | null,
): Promise<ResultadoGacha> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  if (
    typeof jogoTexto !== "string" ||
    typeof uidTexto !== "string" ||
    typeof servidor !== "string" ||
    typeof apelido !== "string"
  ) {
    return { ok: false, erro: "invalido" };
  }

  const jogo = lerJogoGacha(jogoTexto);
  const uid = uidTexto.trim();
  // Os jogos do Enka entram pelo vincularContaEnka, não à mão
  if (!jogo || ehJogoEnka(jogo) || !uidValido(uid)) {
    return { ok: false, erro: "invalido" };
  }

  const nivelValido =
    nivel === null || (Number.isInteger(nivel) && nivel >= 1 && nivel <= 200);
  if (!nivelValido) return { ok: false, erro: "invalido" };

  const userId = sessao.user.id;

  // Só quem tem o jogo na biblioteca pode cadastrar a conta dele
  const jogosDaBiblioteca = await buscarJogosGachaDaBiblioteca(userId);
  if (!jogosDaBiblioteca.includes(jogo)) {
    return { ok: false, erro: "fora-da-biblioteca" };
  }

  const regiao = servidor.trim().slice(0, 20) || null;
  const nickname = apelido.trim().slice(0, 40) || null;

  const existente = await prisma.gachaAccount.findUnique({
    where: { userId_game_uid: { userId, game: jogo, uid } },
    select: { id: true },
  });

  if (!existente) {
    const quantas = await prisma.gachaAccount.count({
      where: { userId, game: jogo },
    });
    if (quantas >= MAXIMO_DE_CONTAS_POR_JOGO) {
      return { ok: false, erro: "limite-de-contas" };
    }
  }

  await prisma.gachaAccount.upsert({
    where: { userId_game_uid: { userId, game: jogo, uid } },
    create: {
      userId,
      game: jogo,
      uid,
      source: "MANUAL",
      region: regiao,
      nickname,
      level: nivel,
      details: {},
    },
    update: { region: regiao, nickname, level: nivel },
  });

  revalidatePath("/", "layout");
  return { ok: true };
}
