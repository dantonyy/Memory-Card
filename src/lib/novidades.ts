export const TAMANHO_DA_VERSAO = 20;
export const TAMANHO_DO_TITULO = 80;
export const TAMANHO_DAS_NOVIDADES = 1200;

// Cada linha do texto vira um item da lista
export function linhasDaNovidade(texto: string): string[] {
  return texto
    .split("\n")
    .map((linha) => linha.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);
}
