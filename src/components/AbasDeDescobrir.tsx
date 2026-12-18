"use client";

import { Chip } from "./ui/Chip";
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
          <Chip
            key={aba.chave}
            selecionado={atual.chave === aba.chave}
            onClick={() => setChave(aba.chave)}
          >
            {aba.rotulo}
          </Chip>
        ))}
      </div>

      {atual.cartoes.length > 0 ? (
        <RolagemHorizontal className="mt-3 -mr-4 flex snap-x gap-3.5 overflow-x-auto pr-4 pb-2 [scrollbar-width:none]">
          {atual.cartoes.map((cartao) => (
            <li key={cartao.id} className="w-[148px] shrink-0 snap-start md:w-[176px]">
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
