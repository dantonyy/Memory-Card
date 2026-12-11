import type { JogoGacha } from "./gacha";
import { prisma } from "./prisma";

export type IconeDoCatalogo = {
  // Caminho no CDN (ex.: "/ui/UI_EquipIcon_Bow_Amos.png")
  iconPath: string;
  itemType: "Character" | "Weapon";
};

// Mapa nameKey -> ícone e tipo. Só entram itens que têm ícone; os outros
// usam o emblema de reserva.
export async function buscarIconesDoCatalogo(
  jogo: JogoGacha,
): Promise<Map<string, IconeDoCatalogo>> {
  const itens = await prisma.gachaItem.findMany({
    where: { game: jogo, iconPath: { not: null } },
    select: { nameKey: true, iconPath: true, itemType: true },
  });

  const mapa = new Map<string, IconeDoCatalogo>();
  for (const item of itens) {
    if (!item.iconPath) continue;
    mapa.set(item.nameKey, {
      iconPath: item.iconPath,
      // "Weapon" (Genshin) e "Light Cone" (HSR) usam o mesmo formato de imagem
      itemType:
        item.itemType === "Weapon" || item.itemType === "Light Cone"
          ? "Weapon"
          : "Character",
    });
  }
  return mapa;
}
