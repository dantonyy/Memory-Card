"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// Aceita ou recusa um pedido para seguir o meu perfil (perfil privado).
// Quem decide é sempre o dono: o id dele vem da sessão, nunca do navegador.
export async function responderPedido(
  seguidorId: string,
  aceitar: boolean,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao || typeof aceitar !== "boolean") return { ok: false };
  const eu = sessao.user.id;

  const pedido = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId: seguidorId, followingId: eu } },
    select: { status: true },
  });
  if (!pedido || pedido.status !== "PENDING") return { ok: false };

  await prisma.$transaction(async (tx) => {
    if (!aceitar) {
      await tx.follow.delete({
        where: {
          followerId_followingId: { followerId: seguidorId, followingId: eu },
        },
      });
      return;
    }

    await tx.follow.update({
      where: {
        followerId_followingId: { followerId: seguidorId, followingId: eu },
      },
      data: { status: "ACCEPTED" },
    });

    // Agora o seguimento vale: registra o "X seguiu Y" (se ainda não existir)
    const filtro = {
      actorId: seguidorId,
      type: "FOLLOWED" as const,
      targetUserId: eu,
    };
    const jaExiste = await tx.activity.findFirst({
      where: filtro,
      select: { id: true },
    });
    if (!jaExiste) await tx.activity.create({ data: filtro });
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

// Tira uma pessoa dos meus seguidores. Ela não é avisada. Se o meu perfil for
// privado, para voltar a seguir ela precisa pedir de novo.
export async function removerSeguidor(
  seguidorId: string,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false };
  const eu = sessao.user.id;

  await prisma.$transaction(async (tx) => {
    await tx.follow.deleteMany({
      where: { followerId: seguidorId, followingId: eu, status: "ACCEPTED" },
    });
    await tx.activity.deleteMany({
      where: { actorId: seguidorId, type: "FOLLOWED", targetUserId: eu },
    });
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

// Quantos pedidos para seguir esperam a minha resposta (número do sino no topo)
export async function contarPedidosPendentes(): Promise<number> {
  const sessao = await obterSessao();
  if (!sessao) return 0;
  return prisma.follow.count({
    where: { followingId: sessao.user.id, status: "PENDING" },
  });
}
