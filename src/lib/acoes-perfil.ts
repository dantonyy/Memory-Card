"use server";

import { lerBordaDeAvatar } from "@/lib/bordas-de-avatar";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// Lê a bio do usuário logado (usada para preencher o formulário)
export async function buscarMinhaBio(): Promise<string> {
  const sessao = await obterSessao();
  if (!sessao) return "";

  const usuario = await prisma.user.findUnique({
    where: { id: sessao.user.id },
    select: { bio: true },
  });

  return usuario?.bio ?? "";
}

// Salva a bio do usuário logado. Vazio apaga o texto.
export async function salvarMinhaBio(texto: string): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false };

  // Limite de caracteres (o formulário tem o mesmo valor)
  const limite = 160;

  // Remove caracteres de controle e espaços nas pontas
  const limpo = String(texto)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim();

  // Conta por caractere (emoji conta como 1), não por byte
  if ([...limpo].length > limite) return { ok: false };

  await prisma.user.update({
    where: { id: sessao.user.id },
    data: { bio: limpo === "" ? null : limpo },
  });

  return { ok: true };
}

// Escolhe a borda da foto do usuário logado. null tira a borda.
// A chave vem do navegador, então é validada contra a lista fixa do código.
export async function definirBordaDoAvatar(
  borda: string | null,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false };

  const valida = borda === null ? null : lerBordaDeAvatar(borda);
  if (borda !== null && valida === null) return { ok: false };

  await prisma.user.update({
    where: { id: sessao.user.id },
    data: { bordaDoAvatar: valida },
  });

  return { ok: true };
}
