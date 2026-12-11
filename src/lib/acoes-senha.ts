"use server";

import { headers } from "next/headers";
import { auth } from "./auth";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

const MINIMO = 8;
const MAXIMO = 128;

// A conta de quem está logado tem senha? (Quem entrou só pelo Discord não tem.)
// Lemos só o id da conta de senha, nunca o conteúdo.
export async function buscarTemSenha(): Promise<boolean | null> {
  const sessao = await obterSessao();
  if (!sessao) return null;

  const conta = await prisma.account.findFirst({
    where: { userId: sessao.user.id, providerId: "credential" },
    select: { id: true },
  });
  return conta !== null;
}

export type ResultadoCriarSenha =
  | { ok: true }
  | { ok: false; erro: "login" | "curta" | "ja-tem" | "falha" };

// Cria a primeira senha de uma conta que ainda não tem (ex.: entrou pelo Discord).
// Quem já tem senha usa "Trocar senha", que pede a senha atual.
export async function criarSenha(
  novaSenha: string,
): Promise<ResultadoCriarSenha> {
  // O argumento vem do navegador: nunca confiamos no tipo declarado
  if (
    typeof novaSenha !== "string" ||
    novaSenha.length < MINIMO ||
    novaSenha.length > MAXIMO
  ) {
    return { ok: false, erro: "curta" };
  }

  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  const jaTem = await buscarTemSenha();
  if (jaTem) return { ok: false, erro: "ja-tem" };

  try {
    await auth.api.setPassword({
      body: { newPassword: novaSenha },
      headers: await headers(),
    });
    return { ok: true };
  } catch {
    return { ok: false, erro: "falha" };
  }
}
