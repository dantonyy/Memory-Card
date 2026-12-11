"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// seguir = true  -> segue (perfil público) ou pede para seguir (perfil privado)
// seguir = false -> deixa de seguir, ou cancela o pedido que ainda não foi aceito
// estado devolvido: SEGUINDO, PENDENTE (pedido esperando aprovação) ou NENHUM
export async function definirSeguir(alvoId: string, seguir: boolean) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) return { ok: false as const };

  const eu = sessao.user.id;
  if (eu === alvoId) return { ok: false as const };

  const alvo = await prisma.user.findUnique({
    where: { id: alvoId },
    select: { id: true, profilePublic: true },
  });
  if (!alvo) return { ok: false as const };

  const estado = await prisma.$transaction(async (tx) => {
    const filtroDoEvento = {
      actorId: eu,
      type: "FOLLOWED" as const,
      targetUserId: alvoId,
    };

    if (seguir) {
      const existente = await tx.follow.findUnique({
        where: { followerId_followingId: { followerId: eu, followingId: alvoId } },
        select: { status: true },
      });
      // Já segue (ou já pediu): não muda nada
      if (existente) {
        return existente.status === "ACCEPTED"
          ? ("SEGUINDO" as const)
          : ("PENDENTE" as const);
      }

      // Perfil público: segue na hora. Perfil privado: fica pendente até o dono aceitar.
      const status = alvo.profilePublic ? "ACCEPTED" : "PENDING";
      await tx.follow.create({
        data: { followerId: eu, followingId: alvoId, status },
      });

      // O "X seguiu Y" só aparece quando o seguimento vale de fato
      if (status === "ACCEPTED") {
        const jaExiste = await tx.activity.findFirst({
          where: filtroDoEvento,
          select: { id: true },
        });
        if (!jaExiste) {
          await tx.activity.create({ data: filtroDoEvento });
        }
        return "SEGUINDO" as const;
      }
      return "PENDENTE" as const;
    }

    await tx.follow.deleteMany({
      where: { followerId: eu, followingId: alvoId },
    });
    // Deixou de seguir: o "X seguiu Y" deixa de valer
    await tx.activity.deleteMany({ where: filtroDoEvento });
    return "NENHUM" as const;
  });

  // Atualiza as contagens na tela atual.
  revalidatePath("/", "layout");
  return { ok: true as const, estado };
}
