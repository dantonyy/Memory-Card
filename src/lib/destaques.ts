// Cards que a pessoa pode fixar nos Destaques do cabeçalho do perfil (ao lado
// dos números da biblioteca). O valor é guardado como texto no banco
// (PerfilDestaque.tipo); novos cards entram aqui, sem migration.
export const TIPOS_DE_DESTAQUE = [
  "PITY_GENSHIN",
  "CINQUENTA_GENSHIN",
  "SORTE_GENSHIN",
] as const;

export type TipoDeDestaque = (typeof TIPOS_DE_DESTAQUE)[number];

// Valida um texto que veio do navegador (ou do banco)
export function lerTipoDeDestaque(valor: unknown): TipoDeDestaque | null {
  return TIPOS_DE_DESTAQUE.find((tipo) => tipo === valor) ?? null;
}

// Cards que dependem das estatísticas de Genshin (e da privacidade do histórico).
// Hoje todos dependem; quando entrarem cards de outros jogos, a regra muda aqui.
export function destaqueDependeDoGenshin(tipo: TipoDeDestaque): boolean {
  return TIPOS_DE_DESTAQUE.includes(tipo);
}
