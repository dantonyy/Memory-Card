"use server";

import { prisma } from "./prisma";

export type IconeParaEscolher = {
  id: number;
  name: string;
  kind: string;
  rarity: number | null;
  imageUrl: string;
};

// Ícones de um jogo para o seletor do fórum (raros primeiro, depois por nome)
export async function iconesDoJogo(gameId: number): Promise<IconeParaEscolher[]> {
  if (!Number.isInteger(gameId)) return [];
  return prisma.gameIcon.findMany({
    where: { gameId },
    orderBy: [{ rarity: "desc" }, { name: "asc" }],
    select: { id: true, name: true, kind: true, rarity: true, imageUrl: true },
  });
}
