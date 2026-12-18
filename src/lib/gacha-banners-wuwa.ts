// Banners (cardPoolType) do Wuthering Waves: nome na tela e quais são de arma.
// Os nomes ficam em messages/ (namespace GachaEstatisticas); aqui só a chave de cada um.

export const CHAVE_DO_NOME_DO_BANNER_WUWA = {
  "1": "bannerWuwa1",
  "2": "bannerWuwa2",
  "3": "bannerWuwa3",
  "4": "bannerWuwa4",
  "5": "bannerWuwa5",
  "6": "bannerWuwa6",
  "7": "bannerWuwa7",
} as const;

export type ChaveDoNomeDoBannerWuwa =
  (typeof CHAVE_DO_NOME_DO_BANNER_WUWA)[keyof typeof CHAVE_DO_NOME_DO_BANNER_WUWA];

// Banners em que o item que vem é uma arma (o resto é Ressonante)
export const BANNERS_DE_ARMA_WUWA: ReadonlySet<string> = new Set(["2", "4"]);

export function chaveDoBannerWuwa(
  bannerType: string,
): ChaveDoNomeDoBannerWuwa | null {
  return (
    CHAVE_DO_NOME_DO_BANNER_WUWA[
      bannerType as keyof typeof CHAVE_DO_NOME_DO_BANNER_WUWA
    ] ?? null
  );
}
