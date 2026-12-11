"use server";

import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

export type CampoDePrivacidade = "atividade" | "biblioteca";

// Lê as escolhas de privacidade de quem está logado (true = público).
export async function buscarMinhaPrivacidade(): Promise<{
  atividade: boolean;
  biblioteca: boolean;
}> {
  const sessao = await obterSessao();
  if (!sessao) return { atividade: true, biblioteca: true };

  const usuario = await prisma.user.findUnique({
    where: { id: sessao.user.id },
    select: { activityPublic: true, libraryPublic: true },
  });

  return {
    atividade: usuario?.activityPublic ?? true,
    biblioteca: usuario?.libraryPublic ?? true,
  };
}

// Liga ou desliga uma opção de privacidade de quem está logado. O userId vem da
// sessão; o navegador só diz qual campo e se fica público.
export async function definirPrivacidade(
  campo: CampoDePrivacidade,
  publico: boolean,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao || typeof publico !== "boolean") return { ok: false };

  switch (campo) {
    case "atividade":
      await prisma.user.update({
        where: { id: sessao.user.id },
        data: { activityPublic: publico },
      });
      return { ok: true };
    case "biblioteca":
      await prisma.user.update({
        where: { id: sessao.user.id },
        data: { libraryPublic: publico },
      });
      return { ok: true };
    default:
      return { ok: false };
  }
}
