"use server";

import { revalidatePath } from "next/cache";
import { ehModerador } from "./admin";
import { filtroDeVisibilidade } from "./buscar-postagens";
import { MOTIVOS } from "./denuncias";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

// Qualquer pessoa logada pode denunciar o que não é dela
export async function denunciar(
  postId: number,
  replyId: number | null,
  motivo: string,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  const reason = MOTIVOS.find((valor) => valor === motivo);
  if (!sessao || !reason || !Number.isInteger(postId)) return { ok: false };
  if (replyId !== null && !Number.isInteger(replyId)) return { ok: false };
  const reporterId = sessao.user.id;

  const post = await prisma.post.findFirst({
    where: { id: postId, ...filtroDeVisibilidade(reporterId) },
    select: {
      authorId: true,
      replies: {
        where: { id: replyId ?? 0, hiddenAt: null },
        select: { authorId: true },
      },
    },
  });
  const autor = replyId === null ? post?.authorId : post?.replies[0]?.authorId;
  if (!autor || autor === reporterId) return { ok: false };

  // Denunciar duas vezes a mesma coisa não duplica
  const repetida = await prisma.report.findFirst({
    where: { reporterId, postId, replyId, resolvedAt: null },
    select: { id: true },
  });
  if (repetida) return { ok: true };

  // Contra enxurrada: no máximo 10 denúncias por hora
  const recentes = await prisma.report.count({
    where: {
      reporterId,
      createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  if (recentes >= 10) return { ok: false };

  await prisma.report.create({
    data: { reporterId, postId, replyId, reason },
  });
  return { ok: true };
}

// Ocultar e restaurar dá para desfazer; nada é apagado aqui
export async function moderar(
  postId: number,
  replyId: number | null,
  decisao: "OCULTAR" | "MANTER" | "RESTAURAR",
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao || !(await ehModerador())) return { ok: false };
  if (!Number.isInteger(postId)) return { ok: false };
  if (replyId !== null && !Number.isInteger(replyId)) return { ok: false };
  if (!["OCULTAR", "MANTER", "RESTAURAR"].includes(decisao)) {
    return { ok: false };
  }

  if (decisao !== "MANTER") {
    const data = { hiddenAt: decisao === "OCULTAR" ? new Date() : null };
    if (replyId === null) {
      await prisma.post.updateMany({ where: { id: postId }, data });
    } else {
      await prisma.postReply.updateMany({
        where: { id: replyId, postId },
        data,
      });
    }
  }
  if (decisao !== "RESTAURAR") {
    await prisma.report.updateMany({
      where: { postId, replyId, resolvedAt: null },
      data: {
        resolvedAt: new Date(),
        resolvedById: sessao.user.id,
        outcome: decisao === "OCULTAR" ? "HIDDEN" : "DISMISSED",
      },
    });
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

// Para o número no menu: quantos conteúdos esperam decisão
export async function contarDenunciasPendentes(): Promise<number> {
  if (!(await ehModerador())) return 0;
  const alvos = await prisma.report.findMany({
    where: { resolvedAt: null },
    distinct: ["postId", "replyId"],
    select: { id: true },
  });
  return alvos.length;
}
