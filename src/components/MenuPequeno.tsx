"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Botão só com ícone que abre uma caixinha (usado no canto das publicações)
export function MenuPequeno({
  rotulo,
  icone,
  children,
}: {
  rotulo: string;
  icone: ReactNode;
  children: (fechar: () => void) => ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;

    function aoClicarFora(evento: MouseEvent) {
      if (!raiz.current?.contains(evento.target as Node)) setAberto(false);
    }
    function aoApertarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAberto(false);
    }

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoApertarTecla);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoApertarTecla);
    };
  }, [aberto]);

  return (
    <div ref={raiz} className="relative shrink-0">
      <button
        type="button"
        aria-label={rotulo}
        title={rotulo}
        aria-haspopup="true"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
        className="flex size-9 items-center justify-center rounded-full text-texto-suave hover:bg-white/[.08] hover:text-texto"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {icone}
        </svg>
      </button>

      {aberto && (
        <div className="absolute top-full right-0 z-30 mt-1 flex w-56 flex-col gap-1 rounded-2xl border border-luz bg-fundo/95 p-2 shadow-[0_16px_40px_-12px_rgba(0,0,0,.7)] backdrop-blur-2xl">
          {children(() => setAberto(false))}
        </div>
      )}
    </div>
  );
}
