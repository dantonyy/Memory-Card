// Jogos que podem aparecer como guia na aba Estatísticas. O valor é guardado
// como texto no banco (PerfilEstatistica.jogo). A lista é a mesma dos jogos com
// histórico (gacha-regras.ts): um jogo novo entra aqui sozinho, sem migration.
import { JOGOS_COM_HISTORICO, type JogoComHistorico } from "./gacha-regras";

export const JOGOS_DE_ESTATISTICAS: readonly JogoComHistorico[] =
  JOGOS_COM_HISTORICO;

export type JogoDeEstatisticas = JogoComHistorico;

// Jogos que já têm painel de estatísticas pronto (hoje, todos os com histórico)
export const JOGOS_COM_PAINEL: readonly JogoDeEstatisticas[] =
  JOGOS_COM_HISTORICO;

// Valida um texto que veio do navegador (ou do banco)
export function lerJogoDeEstatisticas(
  valor: unknown,
): JogoDeEstatisticas | null {
  return JOGOS_DE_ESTATISTICAS.find((jogo) => jogo === valor) ?? null;
}
