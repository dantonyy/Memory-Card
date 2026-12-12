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
  papel: true,
  profilePublic: true,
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
    select: {
      id: true,
      name: true,
      username: true,
      displayUsername: true,
      profilePublic: true,
      image: true,
      bordaDoAvatar: true,
      papel: true,
    },
  });
  if (!dono) return null;

  // Os dois totais, para as opções da lateral
  const [seguidores, seguindo] = await Promise.all([
    prisma.follow.count({
      where: { followingId: dono.id, status: "ACCEPTED" },
    }),
    prisma.follow.count({
      where: { followerId: dono.id, status: "ACCEPTED" },
    }),
  ]);

  const pessoas =
    tipo === "seguidores"
      ? (
          await prisma.follow.findMany({
            where: { followingId: dono.id, status: "ACCEPTED" },
            orderBy: { createdAt: "desc" },
            take: LIMITE,
            select: { follower: { select: PESSOA } },
          })
        ).map((ligacao) => ligacao.follower)
      : (
          await prisma.follow.findMany({
            where: { followerId: dono.id, status: "ACCEPTED" },
            orderBy: { createdAt: "desc" },
            take: LIMITE,
            select: { following: { select: PESSOA } },
          })
        ).map((ligacao) => ligacao.following);

  // Dessas pessoas, quais eu já sigo (ou já pedi para seguir)
  const meuEstado =
    meuId && pessoas.length > 0
      ? new Map(
          (
            await prisma.follow.findMany({
              where: {
                followerId: meuId,
                followingId: { in: pessoas.map((pessoa) => pessoa.id) },
              },
              select: { followingId: true, status: true },
            })
          ).map((ligacao) => [ligacao.followingId, ligacao.status] as const),
        )
      : new Map<string, "PENDING" | "ACCEPTED">();

  // Dessas pessoas, quais seguem a mim (para o selo "Amigos" / "Segue você")
  const elesMeSeguem =
    meuId && pessoas.length > 0
      ? new Set(
          (
            await prisma.follow.findMany({
              where: {
                followingId: meuId,
                status: "ACCEPTED",
                followerId: { in: pessoas.map((pessoa) => pessoa.id) },
              },
              select: { followerId: true },
            })
          ).map((ligacao) => ligacao.followerId),
        )
      : new Set<string>();

  return {
    dono,
    totais: { seguidores, seguindo },
    pessoas: pessoas.map((pessoa) => ({
      ...pessoa,
      estado: (meuEstado.get(pessoa.id) === "ACCEPTED"
        ? "SEGUINDO"
        : meuEstado.get(pessoa.id) === "PENDING"
          ? "PENDENTE"
          : "NENHUM") as "NENHUM" | "PENDENTE" | "SEGUINDO",
      souEu: pessoa.id === meuId,
      // amigos = nos seguimos; segueVoce = ela me segue e eu não sigo de volta
      relacao: (elesMeSeguem.has(pessoa.id)
        ? meuEstado.get(pessoa.id) === "ACCEPTED"
          ? "amigos"
          : "segueVoce"
        : null) as "amigos" | "segueVoce" | null,
    })),
  };
}
