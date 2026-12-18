// Estilos do texto formatado das publicações: o editor e a exibição usam os mesmos,
// para o que a pessoa vê ao escrever ser igual ao que aparece no post.
// (Classes escritas por inteiro: o Tailwind só enxerga texto completo.)

export const CLASSES_DO_CORPO =
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-1 [&_blockquote]:border-l-4 [&_blockquote]:border-primaria [&_blockquote]:pl-3 [&_blockquote]:text-texto-suave";

export const CLASSE_DO_TAMANHO = {
  pequeno: "text-xs",
  grande: "text-xl",
} as const;
