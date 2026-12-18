// Leitura do catálogo de itens gacha (tabela gacha_items).
// É a única parte dos cálculos que fala com o banco.

import { ITENS_PADRAO_FIXOS, type ItemPadrao } from "./gacha-regras";
import { prisma } from "./prisma";

type Jogo = "GENSHIN" | "HSR" | "ZZZ" | "WUWA" | "ENDFIELD";

// bannerId -> id do item em destaque naquele banner
export async function buscarDestaquesDosBanners(
  jogo: Jogo,
): Promise<Map<string, string>> {
  const banners = await prisma.gachaBanner.findMany({
    where: { game: jogo },
    select: { bannerId: true, featuredItemId: true },
  });
  return new Map(banners.map((b) => [b.bannerId, b.featuredItemId]));
}

// Itens que estão (ou já estiveram) no banner padrão do jogo, com a data de entrada
export async function buscarItensPadrao(jogo: Jogo): Promise<ItemPadrao[]> {
  const itens = await prisma.gachaItem.findMany({
    where: { game: jogo, standardSince: { not: null } },
    select: { nameKey: true, itemType: true, standardSince: true },
  });

  const doBanco = itens.flatMap((item) =>
    item.standardSince
      ? [
          {
            nameKey: item.nameKey,
            itemType: item.itemType,
            standardSince: item.standardSince,
          },
        ]
      : [],
  );

  // Jogos sem catálogo no banco usam a lista fixa; o que vier do banco manda
  const fixos = (
    ITENS_PADRAO_FIXOS[jogo as keyof typeof ITENS_PADRAO_FIXOS] ?? []
  ).filter(
    (fixo) =>
      !doBanco.some(
        (item) =>
          item.nameKey === fixo.nameKey && item.itemType === fixo.itemType,
      ),
  );
  return [...doBanco, ...fixos];
}
