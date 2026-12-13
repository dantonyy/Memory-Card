"use server";

import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

// Nada de avisar sobre conteúdo que a moderação ocultou
const VISIVEL = {
  post: { hiddenAt: null },
  OR: [{ replyId: null }, { reply: { hiddenAt: null } }],
};

export type ItemDeNotificacao = {
  id: number;
  tipo: "MENTION" | "REPLY";
  nome: string;
  trecho: string;
  postId: number;
  nova: boolean;
};

export async function contarNotificacoesNovas(): Promise<number> {
  const sessao = await obterSessao();
  if (!sessao) return 0;
  return prisma.notification.count({
    where: { userId: sessao.user.id, readAt: null, ...VISIVEL },
  });
}

// Devolve as últimas e marca todas como lidas (é o que acontece ao abrir o sino)
export async function abrirNotificacoes(): Promise<ItemDeNotificacao[]> {
  const sessao = await obterSessao();
  if (!sessao) return [];
  const userId = sessao.user.id;

  const lista = await prisma.notification.findMany({
    where: { userId, ...VISIVEL },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      type: true,
      readAt: true,
      postId: true,
      actor: { select: { name: true } },
      post: { select: { text: true } },
      reply: { select: { text: true } },
    },
  });

  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });

  return lista.map((item) => ({
    id: item.id,
    tipo: item.type,
    nome: item.actor.name,
    trecho: (item.reply?.text ?? item.post.text).slice(0, 80),
    postId: item.postId,
    nova: item.readAt === null,
  }));
}
