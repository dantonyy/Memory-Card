import type { JogoGacha } from "./gacha";
import { SLUG_DO_JOGO } from "./gacha-jogos";
import { prisma } from "./prisma";

// Código da capa (IGDB) de cada jogo de gacha, ou null se o jogo ainda não
// foi importado para o catálogo ou não tem capa.
export async function buscarCapasDosJogosGacha(): Promise<
  Record<JogoGacha, string | null>
> {
  const jogos = await prisma.game.findMany({
    where: { slug: { in: Object.values(SLUG_DO_JOGO) } },
    select: { slug: true, coverImageId: true },
  });
  const porSlug = new Map(jogos.map((jogo) => [jogo.slug, jogo.coverImageId]));

  return {
    GENSHIN: porSlug.get(SLUG_DO_JOGO.GENSHIN) ?? null,
    HSR: porSlug.get(SLUG_DO_JOGO.HSR) ?? null,
    ZZZ: porSlug.get(SLUG_DO_JOGO.ZZZ) ?? null,
    WUWA: porSlug.get(SLUG_DO_JOGO.WUWA) ?? null,
    ENDFIELD: porSlug.get(SLUG_DO_JOGO.ENDFIELD) ?? null,
    SILVERPALACE: porSlug.get(SLUG_DO_JOGO.SILVERPALACE) ?? null,
  };
}
