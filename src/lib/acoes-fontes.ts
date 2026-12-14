"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { FONTES } from "@/lib/noticias";
import { prisma } from "@/lib/prisma";

// seguir = true passa a seguir o portal; false deixa de seguir
export async function definirSeguirFonte(fonteId: string, seguir: boolean) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) return { ok: false as const };

  // O id vem do navegador: só vale se for uma das fontes do código
  if (!FONTES.some((f) => f.id === fonteId)) return { ok: false as const };

  const chave = { userId: sessao.user.id, sourceId: fonteId };

  if (seguir) {
    // upsert: se já existir, não cria de novo nem dá erro
    await prisma.sourceFollow.upsert({
      where: { userId_sourceId: chave },
      create: chave,
      update: {},
    });
  } else {
    await prisma.sourceFollow.deleteMany({ where: chave });
  }

  revalidatePath("/", "layout");
  return { ok: true as const };
}
