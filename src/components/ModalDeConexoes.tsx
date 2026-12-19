"use client";

import { type ReactNode, useRef } from "react";
import { classesDoBotao } from "./ui/Botao";

export function ModalDeConexoes({
  rotuloDoBotao,
  titulo,
  textoFechar,
  iconesDoResto,
  children,
}: {
  rotuloDoBotao: string;
  titulo: string;
  textoFechar: string;
  // Ícones pequenos das conexões que não couberam na lista
  iconesDoResto: ReactNode;
  // A lista completa (itens <li>)
  children: ReactNode;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);

  return (
    <>
      <div className="flex min-h-11 items-center gap-3">
        <button
          type="button"
          onClick={() => dialogo.current?.showModal()}
          className="text-sm font-semibold text-primaria"
        >
          {rotuloDoBotao}
        </button>
        <span className="ml-auto flex gap-1.5">{iconesDoResto}</span>
      </div>

      <dialog
        ref={dialogo}
        // Clicar fora (no fundo escuro) fecha; clicar dentro não
        onClick={(evento) => {
          if (evento.target === evento.currentTarget) dialogo.current?.close();
        }}
        className="m-auto w-[min(92vw,26rem)] rounded-[24px] border border-luz bg-fundo/90 backdrop-blur-2xl p-0 text-texto shadow-suave backdrop:bg-black/60"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">{titulo}</h2>
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className={classesDoBotao({ tamanho: "compacto" })}
            >
              {textoFechar}
            </button>
          </div>
          <ul className="flex max-h-[60vh] flex-col overflow-y-auto">
            {children}
          </ul>
        </div>
      </dialog>
    </>
  );
}
