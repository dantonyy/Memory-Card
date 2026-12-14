"use server";

import { prisma } from "./prisma";
import { obterSessao } from "./sessao";
import { arroba } from "@/lib/arroba";

// Nada de avisar sobre conteúdo que a moderação ocultou
const VISIVEL = {
  post: { hiddenAt: null },
  OR: [{ replyId: null }, { reply: { hiddenAt: null } }],
};

export type ItemDeNotificacao = {
  chave: string;
  tipo: "MENTION" | "REPLY" | "REPORT_RESULT" | "CONTENT_HIDDEN" | "CONTENT_RESTORED" | "FEEDBACK_ANSWERED" | "FEEDBACK_ACCEPTED";
  // Vazio nos avisos da moderação: não se diz quem decidiu
  nome: string;
  trecho: string;
  destino: string;
  nova: boolean;
};

export async function contarNotificacoesNovas(): Promise<number> {
  const sessao = await obterSessao();
  if (!sessao) return 0;
  const userId = sessao.user.id;
  const [avisos, moderacao, envios] = await Promise.all([
    prisma.notification.count({
      where: { userId, readAt: null, ...VISIVEL },
    }),
    prisma.moderationNotice.count({ where: { userId, readAt: null } }),
    prisma.feedback.count({ where: { userId, seenByUser: false } }),
  ]);
  return avisos + moderacao + envios;
}

// Devolve as últimas e marca todas como lidas (é o que acontece ao abrir o sino)
export async function abrirNotificacoes(): Promise<ItemDeNotificacao[]> {
  const sessao = await obterSessao();
  if (!sessao) return [];
  const userId = sessao.user.id;

  const [lista, moderacao, envios] = await Promise.all([
    prisma.notification.findMany({
      where: { userId, ...VISIVEL },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        type: true,
        readAt: true,
        createdAt: true,
        postId: true,
        actor: { select: { name: true, username: true } },
        post: { select: { text: true } },
        reply: { select: { text: true } },
      },
    }),
    prisma.moderationNotice.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        type: true,
        readAt: true,
        createdAt: true,
        excerpt: true,
      },
    }),
    prisma.feedback.findMany({
      where: { userId, answeredAt: { not: null } },
      orderBy: { answeredAt: "desc" },
      take: 10,
      select: {
        id: true,
        body: true,
        status: true,
        answeredAt: true,
        seenByUser: true,
      },
    }),
  ]);

  const agora = new Date();
  await Promise.all([
    prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: agora },
    }),
    prisma.moderationNotice.updateMany({
      where: { userId, readAt: null },
      data: { readAt: agora },
    }),
    prisma.feedback.updateMany({
      where: { userId, seenByUser: false },
      data: { seenByUser: true },
    }),
  ]);

  return [
    ...lista.map((item) => ({
      quando: item.createdAt.getTime(),
      chave: `n${item.id}`,
      tipo: item.type,
      nome: arroba(item.actor),
      trecho: (item.reply?.text ?? item.post.text).slice(0, 80),
      destino: `/comunidade/${item.postId}`,
      nova: item.readAt === null,
    })),
    ...moderacao.map((item) => ({
      quando: item.createdAt.getTime(),
      chave: `m${item.id}`,
      tipo: item.type,
      nome: "",
      trecho: item.excerpt.slice(0, 80),
      destino: "/fale-conosco?aba=denuncias",
      nova: item.readAt === null,
    })),
    ...envios.map((item) => ({
      quando: item.answeredAt!.getTime(),
      chave: `e${item.id}`,
      tipo:
        item.status === "DONE"
          ? ("FEEDBACK_ACCEPTED" as const)
          : ("FEEDBACK_ANSWERED" as const),
      nome: "",
      trecho: item.body.slice(0, 80),
      destino: "/fale-conosco?aba=meus",
      nova: !item.seenByUser,
    })),
  ]
    .sort((a, b) => b.quando - a.quando)
    .slice(0, 10)
    .map(({ quando: _quando, ...item }) => item);
}
