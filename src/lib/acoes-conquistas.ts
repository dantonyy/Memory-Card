"use server";

import { revalidatePath } from "next/cache";
import { CHAVES_DAS_CONQUISTAS } from "./conquistas";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

// Liga ou desliga uma badge no cartão do MEU perfil
export async function definirBadgeNoPerfil(
  chave: string,
  mostrar: boolean,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  // O que vem do navegador é sempre conferido no servidor
  if (!sessao || !CHAVES_DAS_CONQUISTAS.some((valida) => valida === chave)) {
    return { ok: false };
  }

  const pessoa = await prisma.user.findUnique({
    where: { id: sessao.user.id },
    select: { hiddenBadges: true },
  });
  if (!pessoa) return { ok: false };

  const outras = pessoa.hiddenBadges.filter((item) => item !== chave);
  await prisma.user.update({
    where: { id: sessao.user.id },
    data: { hiddenBadges: mostrar ? outras : [...outras, chave] },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}
