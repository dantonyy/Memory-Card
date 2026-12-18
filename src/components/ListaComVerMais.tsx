"use client";

import { useState, type ReactNode } from "react";
import { classesDoBotao } from "./ui/Botao";

const POR_VEZ = 10;

// Mostra os itens aos poucos: 10 de cada vez, a cada clique em "Ver mais".
export function ListaComVerMais({
  itens,
  rotuloVerMais,
  classe = "flex flex-col gap-3",
  porVez = POR_VEZ,
  classeDoItem = "rounded-2xl bg-cartao p-3",
}: {
  itens: { id: number; conteudo: ReactNode }[];
  rotuloVerMais: string;
  // Como os itens se organizam (padrão: um embaixo do outro)
  classe?: string;
  porVez?: number;
  // Aparência de cada item (padrão: cartão simples)
  classeDoItem?: string;
}) {
  const [visiveis, setVisiveis] = useState(porVez);

  return (
    <>
      <ul className={classe}>
        {itens.slice(0, visiveis).map((item) => (
          <li key={item.id} className={classeDoItem}>
            {item.conteudo}
          </li>
        ))}
      </ul>

      {visiveis < itens.length && (
        <button
          type="button"
          onClick={() => setVisiveis((atual) => atual + porVez)}
          className={classesDoBotao({ variante: "secundario" }) + " self-center"}
        >
          {rotuloVerMais}
        </button>
      )}
    </>
  );
}
