import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./prisma";

// Publicações de perfil privado só aparecem para quem o dono aceitou
export function filtroDeVisibilidade(meuId: string | null) {
  return {
    // Ocultada pela moderação não aparece para ninguém
    hiddenAt: null,
    OR: [
      { author: { profilePublic: true } },
      ...(meuId
        ? [
            { authorId: meuId },
            {
              author: {
                followers: {
                  some: { followerId: meuId, status: "ACCEPTED" as const },
                },
              },
            },
          ]
        : []),
    ],
  };
}

const AUTOR = {
  select: {
    name: true,
    username: true,
    image: true,
    bordaDoAvatar: true,
    papel: true,
    profilePublic: true,
  },
} as const;

// Dado pessoal (depende de quem está olhando): sem 'use cache'.
export async function buscarPostagens(
  meuId: string | null,
  filtro: {
    id?: number;
    gameId?: number;
    authorId?: string;
    // "Guardados" e "Respondidas" do perfil
    votes?: { some: { userId: string } };
    replies?: { some: { authorId: string; hiddenAt: null } };
    // Regras com "OU" entram aqui, para não brigar com a de visibilidade
    AND?: Prisma.PostWhereInput[];
  } = {},
  quantidade = 50,
) {
  return prisma.post.findMany({
    // Id, jogo e autor somam com a regra de quem pode ver
    where: { ...filtro, ...filtroDeVisibilidade(meuId) },
    orderBy: { createdAt: "desc" },
    take: quantidade,
    select: {
      id: true,
      gameId: true,
      title: true,
      body: true,
      text: true,
      tag: true,
      genreId: true,
      platformId: true,
      createdAt: true,
      authorId: true,
      author: AUTOR,
      game: { select: { title: true, slug: true, coverImageId: true } },
      _count: { select: { votes: true } },
      // Só o meu voto, para o botão saber se está marcado
      votes: { where: { userId: meuId ?? "" }, select: { userId: true } },
      replies: {
        where: { hiddenAt: null },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          parentId: true,
          text: true,
          createdAt: true,
          authorId: true,
          author: AUTOR,
        },
      },
    },
  });
}
