"use client";

import { useState, type ReactNode } from "react";
import { RolagemHorizontal } from "./RolagemHorizontal";

type Aba = {
  chave: string;
  rotulo: string;
  // Os cartões já chegam desenhados pelo servidor
  cartoes: { id: number; conteudo: ReactNode }[];
};

// Aqui só trocamos qual lista de capas aparece: nenhuma consulta é refeita
export function AbasDeDescobrir({
  abas,
  textoVazio,
}: {
  abas: Aba[];
  textoVazio: string;
}) {
  const [chave, setChave] = useState(abas[0].chave);
  const atual = abas.find((aba) => aba.chave === chave) ?? abas[0];

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        {abas.map((aba) => (
          <button
            key={aba.chave}
            type="button"
            aria-pressed={atual.chave === aba.chave}
            onClick={() => setChave(aba.chave)}
            className={`h-11 rounded-full px-4 text-sm font-semibold ${
              atual.chave === aba.chave
                ? "bg-primaria text-sobre-primaria"
                : "border border-borda text-texto"
            }`}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>

      {atual.cartoes.length > 0 ? (
        <RolagemHorizontal className="mt-3 flex snap-x gap-3 overflow-x-auto pb-2">
          {atual.cartoes.map((cartao) => (
            <li key={cartao.id} className="w-36 shrink-0 snap-start md:w-44">
              {cartao.conteudo}
            </li>
          ))}
        </RolagemHorizontal>
      ) : (
        <p className="mt-3 text-sm text-texto-suave">{textoVazio}</p>
      )}
    </>
  );
}
