import type { ComponentProps } from "react";

// Três jeitos de botão. Primário: a ação principal, em rosa (um botão rosa por área;
// se há dois, um deles está errado).
// Desabilitado nunca usa opacity: troca para o fundo e o texto suaves do tema.
const VARIANTES = {
  primario:
    "botao-acao text-sobre-acao enabled:hover:brightness-110 disabled:[background-image:none] disabled:[box-shadow:none] disabled:bg-cartao-2 disabled:text-texto-suave",
  secundario:
    "vidro text-texto enabled:hover:bg-cartao-2 disabled:text-texto-suave",
  fantasma:
    "text-texto-suave enabled:hover:bg-cartao-2 enabled:hover:text-texto disabled:text-texto-suave",
} as const;

// Compacto: 44 px no celular (alvo de toque) e 36 px a partir de md
const TAMANHOS = {
  normal: "h-11 px-5",
  compacto: "h-11 px-4 md:h-9 md:px-3",
} as const;

type Opcoes = {
  variante?: keyof typeof VARIANTES;
  tamanho?: keyof typeof TAMANHOS;
  className?: string;
};

// As classes de um botão, para quem precisa de um <Link> com cara de botão
export function classesDoBotao({
  variante = "secundario",
  tamanho = "normal",
  className = "",
}: Opcoes = {}) {
  return `inline-flex items-center justify-center gap-2 rounded-controle text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria ${VARIANTES[variante]} ${TAMANHOS[tamanho]} ${className}`.trim();
}

export function Botao({
  variante,
  tamanho,
  className,
  type = "button",
  ...resto
}: ComponentProps<"button"> & Opcoes) {
  return (
    <button
      type={type}
      className={classesDoBotao({ variante, tamanho, className })}
      {...resto}
    />
  );
}
