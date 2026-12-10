// Cards que a pessoa pode fixar nos Destaques da Visão geral. O valor é
// guardado como texto no banco (PerfilDestaque.tipo); novos cards entram aqui,
// sem migration.
export const TIPOS_DE_DESTAQUE = [
  "NUMEROS_BIBLIOTECA",
  "PITY_GENSHIN",
  "CINQUENTA_GENSHIN",
  "SORTE_GENSHIN",
] as const;

export type TipoDeDestaque = (typeof TIPOS_DE_DESTAQUE)[number];

// Valida um texto que veio do navegador (ou do banco)
export function lerTipoDeDestaque(valor: unknown): TipoDeDestaque | null {
  return TIPOS_DE_DESTAQUE.find((tipo) => tipo === valor) ?? null;
}

// Cards que dependem das estatísticas de Genshin (e da privacidade do histórico)
export function destaqueDependeDoGenshin(tipo: TipoDeDestaque): boolean {
  return tipo !== "NUMEROS_BIBLIOTECA";
}
