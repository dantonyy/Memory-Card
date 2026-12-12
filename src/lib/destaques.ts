// Cards que a pessoa pode fixar nos Destaques do cabeçalho do perfil (ao lado
// dos números da biblioteca). O valor é guardado como texto no banco
// (PerfilDestaque.tipo); novos cards entram aqui, sem migration.
import type { JogoComHistorico } from "./gacha-regras";

export const TIPOS_DE_DESTAQUE = [
  "JOGO_GENSHIN",
  "JOGO_HSR",
  "DESEJOS_GERAL",
  "MEDIA_GERAL",
] as const;

export type TipoDeDestaque = (typeof TIPOS_DE_DESTAQUE)[number];

// Cards gerais somam o histórico de todos os jogos com painel
export type TipoGeral = "DESEJOS_GERAL" | "MEDIA_GERAL";
export type TipoDeJogo = Exclude<TipoDeDestaque, TipoGeral>;

// De que jogo é cada card de jogo
export const JOGO_DO_DESTAQUE: Record<TipoDeJogo, JogoComHistorico> = {
  JOGO_GENSHIN: "GENSHIN",
  JOGO_HSR: "HSR",
};

// Valida um texto que veio do navegador (ou do banco)
export function lerTipoDeDestaque(valor: unknown): TipoDeDestaque | null {
  return TIPOS_DE_DESTAQUE.find((tipo) => tipo === valor) ?? null;
}

export function destaqueEhGeral(tipo: TipoDeDestaque): tipo is TipoGeral {
  return tipo === "DESEJOS_GERAL" || tipo === "MEDIA_GERAL";
}
