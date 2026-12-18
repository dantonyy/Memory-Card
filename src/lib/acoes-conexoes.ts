"use server";

import { revalidatePath } from "next/cache";
import { limparDadosDaSteam } from "./dados-da-steam";
import {
  importarBibliotecaSteam,
  type ResultadoImportacao,
} from "./importar-steam";
import {
  MAXIMO_DE_CONEXOES,
  chaveDeConexaoValida,
} from "./ordem-das-conexoes";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

export type ResultadoDesvincular =
  | { ok: true }
  | { ok: false; erro: "login" | "ultimo" };

export async function desvincularSteam(): Promise<ResultadoDesvincular> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  await prisma.externalAccount.deleteMany({
    where: { userId: sessao.user.id, provider: "STEAM" },
  });
  await limparDadosDaSteam(sessao.user.id);
  return { ok: true };
}

export async function desvincularDiscord(): Promise<ResultadoDesvincular> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  const userId = sessao.user.id;
  const contas = await prisma.account.findMany({
    where: { userId },
    select: { providerId: true },
  });

  const doDiscord = contas.filter((conta) => conta.providerId === "discord");
  if (doDiscord.length === 0) return { ok: true };

  // Sobrando só o Discord, a pessoa ficaria sem nenhum jeito de entrar
  if (contas.length - doDiscord.length < 1) {
    return { ok: false, erro: "ultimo" };
  }

  await prisma.account.deleteMany({
    where: { userId, providerId: "discord" },
  });
  return { ok: true };
}

export type ResultadoOrdem =
  | { ok: true }
  | { ok: false; erro: "login" | "invalido" };

// Guarda a ordem das conexões na lateral do perfil (lista de chaves, na ordem escolhida)
export async function salvarOrdemDasConexoes(
  chaves: string[],
): Promise<ResultadoOrdem> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  // Tudo que vem do navegador é conferido de novo aqui
  if (
    !Array.isArray(chaves) ||
    chaves.length > MAXIMO_DE_CONEXOES ||
    !chaves.every(chaveDeConexaoValida) ||
    new Set(chaves).size !== chaves.length
  ) {
    return { ok: false, erro: "invalido" };
  }

  await prisma.user.update({
    where: { id: sessao.user.id },
    data: { conexoesOrdem: chaves },
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function importarSteam(): Promise<ResultadoImportacao> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "sem-steam" };

  const resultado = await importarBibliotecaSteam(sessao.user.id);

  // A importação mexe na Biblioteca e nas horas do Início
  if (resultado.ok) revalidatePath("/", "layout");

  return resultado;
}
