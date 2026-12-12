"use client";

import { useState, type ReactNode } from "react";

type Props = {
  titulo: string;
  rotuloTudo: string;
  rotuloAvaliacoes: string;
  textoSemAvaliacoes: string;
  itens: { id: number; avaliacao: boolean; conteudo: ReactNode }[];
};

// Os itens já chegam desenhados pelo servidor; aqui no navegador só escondemos
// os que não passam no filtro (por isso não precisa consultar o banco de novo).
export function FiltroDoFeed({
  titulo,
  rotuloTudo,
  rotuloAvaliacoes,
  textoSemAvaliacoes,
  itens,
}: Props) {
  const [soAvaliacoes, setSoAvaliacoes] = useState(false);
  const visiveis = soAvaliacoes ? itens.filter((i) => i.avaliacao) : itens;

  const classe = (ativo: boolean) =>
    `h-11 rounded-full px-4 text-sm font-semibold ${
      ativo
        ? "bg-primaria text-sobre-primaria"
        : "border border-borda text-texto"
    }`;

  return (
    <>
      <div className="flex items-center gap-2">
        <h2 id="feed-titulo" className="mr-auto font-display text-xl font-bold">
          {titulo}
        </h2>
        <button
          type="button"
          aria-pressed={!soAvaliacoes}
          onClick={() => setSoAvaliacoes(false)}
          className={classe(!soAvaliacoes)}
        >
          {rotuloTudo}
        </button>
        <button
          type="button"
          aria-pressed={soAvaliacoes}
          onClick={() => setSoAvaliacoes(true)}
          className={classe(soAvaliacoes)}
        >
          {rotuloAvaliacoes}
        </button>
      </div>

      {visiveis.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-3">
          {visiveis.map((item) => (
            <li key={item.id} className="rounded-cartao bg-cartao p-3.5">
              {item.conteudo}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-cartao bg-cartao p-5 text-sm text-texto-suave">
          {textoSemAvaliacoes}
        </p>
      )}
    </>
  );
}
