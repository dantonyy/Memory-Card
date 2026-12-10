import { prisma } from "./prisma";

// Dado pessoal (quem eu sigo): sem 'use cache'.

export type TipoDeLista = "seguidores" | "seguindo";

// Por enquanto sem paginação: as 100 ligações mais recentes
const LIMITE = 100;

const PESSOA = {
  id: true,
  name: true,
  username: true,
  displayUsername: true,
  image: true,
  bordaDoAvatar: true,
} as const;

// Quem segue a pessoa do perfil (seguidores) ou quem ela segue (seguindo).
// meuId (se logado) serve para marcar quem eu já sigo na lista.
export async function buscarListaDePessoas(
  usuario: string,
  tipo: TipoDeLista,
  meuId: string | null,
) {
  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true, name: true, username: true, displayUsername: true },
  });
  if (!dono) return null;

  const pessoas =
    tipo === "seguidores"
      ? (
          await prisma.follow.findMany({
            where: { followingId: dono.id },
            orderBy: { createdAt: "desc" },
            take: LIMITE,
            select: { follower: { select: PESSOA } },
          })
        ).map((ligacao) => ligacao.follower)
      : (
          await prisma.follow.findMany({
            where: { followerId: dono.id },
            orderBy: { createdAt: "desc" },
            take: LIMITE,
            select: { following: { select: PESSOA } },
          })
        ).map((ligacao) => ligacao.following);

  // Dessas pessoas, quais eu já sigo
  const euSigo =
    meuId && pessoas.length > 0
      ? new Set(
          (
            await prisma.follow.findMany({
              where: {
                followerId: meuId,
                followingId: { in: pessoas.map((pessoa) => pessoa.id) },
              },
              select: { followingId: true },
            })
          ).map((ligacao) => ligacao.followingId),
        )
      : new Set<string>();

  return {
    dono,
    pessoas: pessoas.map((pessoa) => ({
      ...pessoa,
      euSigo: euSigo.has(pessoa.id),
      souEu: pessoa.id === meuId,
    })),
  };
}
