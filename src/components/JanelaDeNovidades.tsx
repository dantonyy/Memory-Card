"use client";

import { useEffect, useRef } from "react";
import { marcarNovidadeVista } from "@/lib/acoes-novidades";
import { AutorDaNovidade, type Autor } from "./AutorDaNovidade";
import { IdeiasDaVersao, type Ideia } from "./IdeiasDaVersao";

export function JanelaDeNovidades({
  id,
  etiqueta,
  titulo,
  itens,
  textoFechar,
  autor,
  ideias,
}: {
  id: number;
  etiqueta: string;
  titulo: string;
  itens: string[];
  textoFechar: string;
  autor: Autor;
  ideias: Ideia[];
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const vista = useRef<number | null>(null);

  useEffect(() => {
    const janela = dialogo.current;
    if (janela && !janela.open && vista.current !== id) janela.showModal();
    // Ao sair da página, fecha sem marcar como vista
    return () => janela?.close();
  }, [id]);

  function concluir() {
    vista.current = id;
    dialogo.current?.close();
    void marcarNovidadeVista(id);
  }

  return (
    <dialog
      ref={dialogo}
      // Tecla Esc
      onCancel={concluir}
      aria-labelledby="janela-de-novidades-titulo"
      className="m-auto w-[min(92vw,28rem)] rounded-cartao bg-cartao p-0 text-texto shadow-suave backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold text-primaria-clara">{etiqueta}</p>
          <h2
            id="janela-de-novidades-titulo"
            className="font-display text-xl font-bold"
          >
            {titulo}
          </h2>
          {/* Abrir o perfil também conta como ter visto */}
          <AutorDaNovidade autor={autor} aoAbrir={concluir} />
        </div>
        <div className="flex max-h-[50vh] flex-col gap-3 overflow-y-auto">
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm">
            {itens.map((item, indice) => (
              <li key={indice}>{item}</li>
            ))}
          </ul>
          <IdeiasDaVersao ideias={ideias} aoAbrir={concluir} />
        </div>
        <button
          type="button"
          onClick={concluir}
          className="min-h-11 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
        >
          {textoFechar}
        </button>
      </div>
    </dialog>
  );
}
