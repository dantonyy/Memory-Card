"use client";

import { useState, type ReactNode } from "react";

// No celular os filtros ficam recolhidos atrás de um botão "Filtros" (com a
// quantidade de filtros ativos); no computador aparecem sempre. Os seletores
// chegam prontos do servidor como `children`, então só a abertura é estado aqui.
export function FiltrosRecolhiveis({
  rotulo,
  ativos,
  children,
}: {
  rotulo: string;
  ativos: number;
  children: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto((valor) => !valor)}
        aria-expanded={aberto}
        aria-controls="filtros-do-catalogo"
        className={`inline-flex h-11 w-fit items-center gap-2 rounded-full border px-4 text-sm font-semibold md:hidden ${
          aberto || ativos > 0
            ? "border-primaria-clara/70 bg-primaria/15 text-texto"
            : "vidro border-luz text-texto-suave"
        }`}
      >
        {rotulo}
        {ativos > 0 && (
          <span className="rounded-full bg-primaria px-2 text-xs font-bold text-sobre-primaria">
            {ativos}
          </span>
        )}
        <span aria-hidden="true" className="text-xs">
          {aberto ? "▲" : "▼"}
        </span>
      </button>
      <div
        id="filtros-do-catalogo"
        className={`${aberto ? "grid" : "hidden"} grid-cols-2 items-end gap-3 md:flex md:flex-wrap`}
      >
        {children}
      </div>
    </>
  );
}
