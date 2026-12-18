import { JOGOS_GACHA, type JogoGacha } from "./gacha";
import { prisma } from "./prisma";

// Slug de cada jogo gacha no catálogo (IGDB), como está no nosso banco
export const SLUG_DO_JOGO: Record<JogoGacha, string> = {
  GENSHIN: "genshin-impact",
  HSR: "honkai-star-rail",
  ZZZ: "zenless-zone-zero",
  WUWA: "wuthering-waves",
  ENDFIELD: "arknights-endfield",
  SILVERPALACE: "silver-palace",
};

// Quais jogos de gacha a pessoa tem na biblioteca (em qualquer status)
export async function buscarJogosGachaDaBiblioteca(
  userId: string,
): Promise<JogoGacha[]> {
  const jogos = await prisma.game.findMany({
    where: { slug: { in: Object.values(SLUG_DO_JOGO) } },
    select: { id: true, slug: true },
  });
  if (jogos.length === 0) return [];

  const entradas = await prisma.libraryEntry.findMany({
    where: { userId, gameId: { in: jogos.map((jogo) => jogo.id) } },
    select: { gameId: true },
  });

  const idsNaBiblioteca = new Set(entradas.map((entrada) => entrada.gameId));
  const slugsNaBiblioteca = new Set(
    jogos
      .filter((jogo) => idsNaBiblioteca.has(jogo.id))
      .map((jogo) => jogo.slug),
  );

  // Mantém a ordem de JOGOS_GACHA
  return JOGOS_GACHA.filter((jogo) =>
    slugsNaBiblioteca.has(SLUG_DO_JOGO[jogo]),
  );
}
