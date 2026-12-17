"use client";

import { useState } from "react";
import { LinhaDeJogo } from "./LinhaDeJogo";

type Jogo = {
  id: number;
  title: string;
  slug: string;
  coverImageId: string | null;
  detalhe: string | null;
};

type Aba = { chave: string; rotulo: string; jogos: Jogo[] };

// As listas já chegam prontas do servidor; aqui só trocamos qual delas aparece.
export function AbasDeLancamentos({
  abas,
  rotuloDasAbas,
  textoVazio,
}: {
  abas: Aba[];
  rotuloDasAbas: string;
  textoVazio: string;
}) {
  const [chave, setChave] = useState(abas[0].chave);
  const atual = abas.find((aba) => aba.chave === chave) ?? abas[0];

  return (
    <>
      {/* Seletor no lugar das abas: cabe em qualquer largura de tela */}
      <div className="relative mt-3">
        <select
          value={atual.chave}
          onChange={(evento) => setChave(evento.target.value)}
          aria-label={rotuloDasAbas}
          className="h-10 w-full cursor-pointer appearance-none rounded-full bg-cartao-2 pr-10 pl-4 text-sm font-semibold text-texto outline-none focus-visible:ring-2 focus-visible:ring-primaria"
        >
          {abas.map((aba) => (
            <option key={aba.chave} value={aba.chave}>
              {aba.rotulo}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-texto-suave"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 8l5 5 5-5" />
        </svg>
      </div>

      {atual.jogos.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-3">
          {atual.jogos.map((jogo) => (
            <li key={jogo.id}>
              <LinhaDeJogo jogo={jogo} detalhe={jogo.detalhe} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-texto-suave">{textoVazio}</p>
      )}
    </>
  );
}
