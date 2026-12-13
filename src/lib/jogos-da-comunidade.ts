import { filtroDeVisibilidade } from "./buscar-postagens";
import { prisma } from "./prisma";

const JOGO = { id: true, title: true, slug: true, coverImageId: true } as const;

// Jogos com mais publicações que eu posso ver
export async function buscarJogosEmDiscussao(meuId: string | null) {
  const grupos = await prisma.post.groupBy({
    by: ["gameId"],
    where: { gameId: { not: null }, ...filtroDeVisibilidade(meuId) },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 9,
  });
  const ids = grupos.flatMap((g) => (g.gameId === null ? [] : [g.gameId]));
  const jogos = await prisma.game.findMany({
    where: { id: { in: ids } },
    select: JOGO,
  });

  // Na ordem da contagem
  return grupos.flatMap((grupo) => {
    const jogo = jogos.find((j) => j.id === grupo.gameId);
    return jogo ? [{ ...jogo, total: grupo._count.id }] : [];
  });
}

// Atalho: o que estou jogando agora
export async function buscarJogosQueEstouJogando(userId: string) {
  const entradas = await prisma.libraryEntry.findMany({
    where: { userId, status: "PLAYING" },
    orderBy: { statusChangedAt: "desc" },
    take: 6,
    select: { game: { select: JOGO } },
  });
  return entradas.map((entrada) => entrada.game);
}
