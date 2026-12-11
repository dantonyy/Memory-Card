"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

export type CampoDePrivacidade = "perfil" | "atividade" | "biblioteca";

// Lê as escolhas de privacidade de quem está logado (true = público).
export async function buscarMinhaPrivacidade(): Promise<{
  perfil: boolean;
  atividade: boolean;
  biblioteca: boolean;
}> {
  const sessao = await obterSessao();
  if (!sessao) return { perfil: true, atividade: true, biblioteca: true };

  const usuario = await prisma.user.findUnique({
    where: { id: sessao.user.id },
    select: { profilePublic: true, activityPublic: true, libraryPublic: true },
  });

  return {
    perfil: usuario?.profilePublic ?? true,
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
    case "perfil":
      await prisma.user.update({
        where: { id: sessao.user.id },
        data: { profilePublic: publico },
      });
      // O perfil (e os botões de seguir) mudam de aparência para os visitantes
      revalidatePath("/", "layout");
      return { ok: true };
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
