import type { ComponentProps } from "react";
import { classeCampo } from "./estilos";

// <select> com a mesma cara dos outros campos (sem a seta padrão do navegador).
// O className vai para a caixa de fora, para controlar a largura.
export function Selecao({
  className = "",
  children,
  ...resto
}: ComponentProps<"select">) {
  return (
    <div className={`relative min-w-0 ${className}`}>
      <select
        {...resto}
        className={`${classeCampo} w-full appearance-none pr-9`}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-texto-suave"
      >
        <path d="m5 8 5 5 5-5" />
      </svg>
    </div>
  );
}
