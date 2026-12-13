// Usado pelo formulário (navegador) e pelo servidor
export const TAGS_DE_POSTAGEM = ["QUESTION", "TIP", "ACHIEVEMENT"] as const;

export const TAMANHO_DA_POSTAGEM = 2000;
export const TAMANHO_DA_RESPOSTA = 1000;

// "@usuario": as mesmas letras aceitas no nome de usuário. O grupo de antes evita
// marcar pedaços de e-mail.
export const PADRAO_DE_MENCAO = /(^|[^a-zA-Z0-9_.@])@([a-zA-Z0-9_.]{3,20})/g;

// Nomes citados no texto, sem repetir. O ponto final da frase não faz parte.
export function extrairMencoes(texto: string): string[] {
  const nomes = [...texto.matchAll(PADRAO_DE_MENCAO)].map((achado) =>
    achado[2].replace(/\.+$/, "").toLowerCase(),
  );
  return [...new Set(nomes)];
}
