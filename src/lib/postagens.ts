// Usado pelo formulário (navegador) e pelo servidor
export const TAGS_DE_POSTAGEM = ["QUESTION", "TIP", "ACHIEVEMENT"] as const;

export const TAMANHO_DA_POSTAGEM = 2000;
export const TAMANHO_DO_TITULO = 100;
export const TAMANHO_DA_RESPOSTA = 1000;

// "@usuario": as mesmas letras aceitas no nome de usuário. O grupo de antes evita
// marcar pedaços de e-mail.
export const PADRAO_DE_MENCAO = /(^|[^a-zA-Z0-9_.@])@([a-zA-Z0-9_.]{3,20})/g;

// Nomes citados no texto, sem repetir. O ponto final da frase não faz parte.
// Ícone de um jogo no meio do texto: "[[ic:123]]", onde 123 é o id em game_icons
export const PADRAO_DE_ICONE = /\[\[ic:(\d{1,9})\]\]/g;
export const MAX_ICONES_POR_TEXTO = 20;

export function marcadorDeIcone(id: number): string {
  return `[[ic:${id}]]`;
}

// Ids dos ícones citados no texto, sem repetir
export function extrairIcones(texto: string): number[] {
  const ids = [...texto.matchAll(PADRAO_DE_ICONE)].map((achado) =>
    Number(achado[1]),
  );
  return [...new Set(ids)];
}

export function extrairMencoes(texto: string): string[] {
  const nomes = [...texto.matchAll(PADRAO_DE_MENCAO)].map((achado) =>
    achado[2].replace(/\.+$/, "").toLowerCase(),
  );
  return [...new Set(nomes)];
}
