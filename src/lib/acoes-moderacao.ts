"use server";

import { revalidatePath } from "next/cache";
import { buscarMeuPapel, ehModerador } from "./admin";
import { filtroDeVisibilidade } from "./buscar-postagens";
import { MOTIVOS, TAMANHO_DA_MENSAGEM, TAMANHO_DO_TRECHO } from "./denuncias";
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
      text: true,
      replies: {
        where: { id: replyId ?? 0, hiddenAt: null },
        select: { authorId: true, text: true },
      },
    },
  });
  const alvo = replyId === null ? post : post?.replies[0];
  if (!alvo || alvo.authorId === reporterId) return { ok: false };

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
    data: {
      reporterId,
      postId,
      replyId,
      onReply: replyId !== null,
      targetUserId: alvo.authorId,
      excerpt: alvo.text.slice(0, TAMANHO_DO_TRECHO),
      reason,
    },
  });
  return { ok: true };
}

function limpar(mensagem: unknown) {
  if (typeof mensagem !== "string") return null;
  return mensagem.trim().slice(0, TAMANHO_DA_MENSAGEM) || null;
}

// Ocultar e restaurar dá para desfazer; nada é apagado aqui
export async function moderar(
  postId: number,
  replyId: number | null,
  decisao: "OCULTAR" | "MANTER" | "RESTAURAR",
  mensagens: { denunciante?: string; autor?: string } = {},
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao || !(await ehModerador())) return { ok: false };
  if (!Number.isInteger(postId)) return { ok: false };
  if (replyId !== null && !Number.isInteger(replyId)) return { ok: false };
  if (!["OCULTAR", "MANTER", "RESTAURAR"].includes(decisao)) {
    return { ok: false };
  }

  const conteudo =
    replyId === null
      ? await prisma.post.findUnique({
          where: { id: postId },
          select: { authorId: true, text: true, hiddenAt: true },
        })
      : await prisma.postReply.findFirst({
          where: { id: replyId, postId },
          select: { authorId: true, text: true, hiddenAt: true },
        });
  if (!conteudo) return { ok: false };
  // Moderador não decide sobre o próprio conteúdo (o administrador pode)
  if (
    conteudo.authorId === sessao.user.id &&
    (await buscarMeuPapel()) !== "ADMIN"
  ) {
    return { ok: false };
  }
  const excerpt = conteudo.text.slice(0, TAMANHO_DO_TRECHO);
  const pendentes = await prisma.report.findMany({
    where: { postId, replyId, resolvedAt: null },
    select: { reporterId: true, reason: true },
  });

  // Só muda (e só avisa o autor) se o estado for mesmo diferente
  const muda =
    (decisao === "OCULTAR" && !conteudo.hiddenAt) ||
    (decisao === "RESTAURAR" && conteudo.hiddenAt !== null);
  if (muda) {
    const data = { hiddenAt: decisao === "OCULTAR" ? new Date() : null };
    if (replyId === null) {
      await prisma.post.update({ where: { id: postId }, data });
    } else {
      await prisma.postReply.update({ where: { id: replyId }, data });
    }
    await prisma.moderationNotice.create({
      data: {
        userId: conteudo.authorId,
        type: decisao === "OCULTAR" ? "CONTENT_HIDDEN" : "CONTENT_RESTORED",
        reason: decisao === "OCULTAR" ? (pendentes[0]?.reason ?? null) : null,
        excerpt,
        message: limpar(mensagens.autor),
      },
    });
  }

  if (decisao !== "RESTAURAR" && pendentes.length > 0) {
    const outcome = decisao === "OCULTAR" ? "HIDDEN" : "DISMISSED";
    const message = limpar(mensagens.denunciante);
    await prisma.report.updateMany({
      where: { postId, replyId, resolvedAt: null },
      data: {
        resolvedAt: new Date(),
        resolvedById: sessao.user.id,
        outcome,
        reporterMessage: message,
      },
    });
    await prisma.moderationNotice.createMany({
      data: [...new Set(pendentes.map((d) => d.reporterId))].map((userId) => ({
        userId,
        type: "REPORT_RESULT" as const,
        outcome,
        excerpt,
        message,
      })),
    });
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

// Para o número no menu: quantos conteúdos esperam decisão
export async function contarDenunciasPendentes(): Promise<number> {
  if (!(await ehModerador())) return 0;
  const alvos = await prisma.report.findMany({
    where: { resolvedAt: null, postId: { not: null } },
    distinct: ["postId", "replyId"],
    select: { id: true },
  });
  return alvos.length;
}
