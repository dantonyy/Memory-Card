// Cards que a pessoa pode fixar nos Destaques do cabeçalho do perfil (ao lado
// dos números da biblioteca). O valor é guardado como texto no banco
// (PerfilDestaque.tipo). Há um card por jogo com histórico (JOGO_<JOGO>), criado a
// partir da lista única em gacha-regras.ts, e os cards gerais.
import { JOGOS_COM_HISTORICO, type JogoComHistorico } from "./gacha-regras";

// Cards gerais somam o histórico de todos os jogos com histórico
export type TipoGeral = "DESEJOS_GERAL" | "MEDIA_GERAL";
export type TipoDeJogo = `JOGO_${JogoComHistorico}`;
export type TipoDeDestaque = TipoDeJogo | TipoGeral;

export const TIPOS_DE_DESTAQUE: readonly TipoDeDestaque[] = [
  ...JOGOS_COM_HISTORICO.map((jogo): TipoDeJogo => `JOGO_${jogo}`),
  "DESEJOS_GERAL",
  "MEDIA_GERAL",
];

// De que jogo é cada card de jogo
export const JOGO_DO_DESTAQUE = Object.fromEntries(
  JOGOS_COM_HISTORICO.map((jogo) => [`JOGO_${jogo}`, jogo]),
) as Record<TipoDeJogo, JogoComHistorico>;

// Como o jogo chama o desejo: escolhe o texto "X por 5★" do card (messages: Destaques.media).
// Record completo: um jogo novo só compila depois de escolher a palavra dele.
export const UNIDADE_DO_JOGO: Record<
  JogoComHistorico,
  "desejos" | "saltos" | "sinais" | "convocacoes"
> = {
  GENSHIN: "desejos",
  HSR: "saltos",
  ZZZ: "sinais",
  WUWA: "convocacoes",
};

// Valida um texto que veio do navegador (ou do banco)
export function lerTipoDeDestaque(valor: unknown): TipoDeDestaque | null {
  return TIPOS_DE_DESTAQUE.find((tipo) => tipo === valor) ?? null;
}

export function destaqueEhGeral(tipo: TipoDeDestaque): tipo is TipoGeral {
  return tipo === "DESEJOS_GERAL" || tipo === "MEDIA_GERAL";
}
