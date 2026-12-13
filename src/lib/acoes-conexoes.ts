"use server";

import { revalidatePath } from "next/cache";
import { limparDadosDaSteam } from "./dados-da-steam";
import {
  importarBibliotecaSteam,
  type ResultadoImportacao,
} from "./importar-steam";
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

export async function importarSteam(): Promise<ResultadoImportacao> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "sem-steam" };

  const resultado = await importarBibliotecaSteam(sessao.user.id);

  // A importação mexe na Biblioteca e nas horas do Início
  if (resultado.ok) revalidatePath("/", "layout");

  return resultado;
}
