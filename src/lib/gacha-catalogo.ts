// Leitura do catálogo de itens gacha (tabela gacha_items).
// É a única parte dos cálculos que fala com o banco.

import type { ItemPadrao } from "./gacha-regras";
import { prisma } from "./prisma";

type Jogo = "GENSHIN" | "HSR" | "ZZZ" | "WUWA" | "ENDFIELD";

// Itens que estão (ou já estiveram) no banner padrão do jogo, com a data de entrada
export async function buscarItensPadrao(jogo: Jogo): Promise<ItemPadrao[]> {
  const itens = await prisma.gachaItem.findMany({
    where: { game: jogo, standardSince: { not: null } },
    select: { nameKey: true, itemType: true, standardSince: true },
  });

  return itens.flatMap((item) =>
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
}
