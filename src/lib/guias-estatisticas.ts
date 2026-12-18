// Jogos que podem aparecer como guia na aba Estatísticas. O valor é guardado
// como texto no banco (PerfilEstatistica.jogo); novos jogos entram aqui, sem migration.
export const JOGOS_DE_ESTATISTICAS = ["GENSHIN", "HSR", "ZZZ"] as const;

export type JogoDeEstatisticas = (typeof JOGOS_DE_ESTATISTICAS)[number];

// Jogos que já têm painel de estatísticas pronto. Os outros mostram "em breve".
export const JOGOS_COM_PAINEL: readonly JogoDeEstatisticas[] = [
  "GENSHIN",
  "HSR",
  "ZZZ",
];

// Valida um texto que veio do navegador (ou do banco)
export function lerJogoDeEstatisticas(
  valor: unknown,
): JogoDeEstatisticas | null {
  return JOGOS_DE_ESTATISTICAS.find((jogo) => jogo === valor) ?? null;
}
