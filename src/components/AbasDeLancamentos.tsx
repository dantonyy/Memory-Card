"use client";

import { Selecao } from "./ui/Selecao";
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
      <Selecao
        value={atual.chave}
        onChange={(evento) => setChave(evento.target.value)}
        aria-label={rotuloDasAbas}
        className="mt-3"
      >
        {abas.map((aba) => (
          <option key={aba.chave} value={aba.chave}>
            {aba.rotulo}
          </option>
        ))}
      </Selecao>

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
