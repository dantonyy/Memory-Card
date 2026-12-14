"use client";

import { useState, type ReactNode } from "react";

const POR_VEZ = 10;

// Mostra os itens aos poucos: 10 de cada vez, a cada clique em "Ver mais".
export function ListaComVerMais({
  itens,
  rotuloVerMais,
  classe = "flex flex-col gap-3",
  porVez = POR_VEZ,
}: {
  itens: { id: number; conteudo: ReactNode }[];
  rotuloVerMais: string;
  // Como os itens se organizam (padrão: um embaixo do outro)
  classe?: string;
  porVez?: number;
}) {
  const [visiveis, setVisiveis] = useState(porVez);

  return (
    <>
      <ul className={classe}>
        {itens.slice(0, visiveis).map((item) => (
          <li key={item.id} className="rounded-2xl bg-cartao p-3">
            {item.conteudo}
          </li>
        ))}
      </ul>

      {visiveis < itens.length && (
        <button
          type="button"
          onClick={() => setVisiveis((atual) => atual + porVez)}
          className="min-h-11 self-center rounded-full border border-borda px-5 text-sm font-bold"
        >
          {rotuloVerMais}
        </button>
      )}
    </>
  );
}
