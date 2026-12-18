"use client";

import { useId, useState, type ReactNode } from "react";

// Mostra um título (ou frase) com um "?" ao lado. Clicando no "?", a explicação
// aparece logo abaixo; clicando de novo, some. Assim o texto de ajuda não fica
// pesando na tela o tempo todo.
export function ComAjuda({
  ajuda,
  rotuloDoBotao,
  centralizado = false,
  children,
}: {
  ajuda: ReactNode;
  rotuloDoBotao: string;
  centralizado?: boolean;
  children: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const id = useId();

  return (
    <div
      className={`flex min-w-0 flex-col gap-1.5 ${centralizado ? "items-center text-center" : ""}`}
    >
      <div
        className={`flex items-center gap-2 ${centralizado ? "justify-center" : ""}`}
      >
        {children}
        <button
          type="button"
          onClick={() => setAberto((valor) => !valor)}
          aria-expanded={aberto}
          aria-controls={id}
          aria-label={rotuloDoBotao}
          className={`relative inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] leading-none font-bold before:absolute before:-inset-3 before:content-[''] ${
            aberto
              ? "border-primaria-clara bg-primaria/25 text-texto"
              : "border-luz bg-white/5 text-texto-suave hover:text-texto"
          }`}
        >
          ?
        </button>
      </div>
      {aberto && (
        <div
          id={id}
          className="flex flex-col gap-1 rounded-[14px] bg-white/5 px-3 py-2 text-xs text-texto-suave"
        >
          {ajuda}
        </div>
      )}
    </div>
  );
}
