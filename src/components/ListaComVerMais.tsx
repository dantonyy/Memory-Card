"use client";

import { useState, type ReactNode } from "react";

const POR_VEZ = 10;

// Mostra os itens aos poucos: 10 de cada vez, a cada clique em "Ver mais".
export function ListaComVerMais({
  itens,
  rotuloVerMais,
}: {
  itens: { id: number; conteudo: ReactNode }[];
  rotuloVerMais: string;
}) {
  const [visiveis, setVisiveis] = useState(POR_VEZ);

  return (
    <>
      <ul className="flex flex-col gap-3">
        {itens.slice(0, visiveis).map((item) => (
          <li key={item.id} className="rounded-2xl bg-cartao p-3">
            {item.conteudo}
          </li>
        ))}
      </ul>

      {visiveis < itens.length && (
        <button
          type="button"
          onClick={() => setVisiveis((atual) => atual + POR_VEZ)}
          className="min-h-11 self-center rounded-full border border-borda px-5 text-sm font-bold"
        >
          {rotuloVerMais}
        </button>
      )}
    </>
  );
}
