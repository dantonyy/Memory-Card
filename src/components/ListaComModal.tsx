"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, type ReactNode } from "react";
import { classesDoBotao } from "./ui/Botao";

// Mostra só os primeiros itens de uma lista. Se houver mais, aparece o botão
// "Ver todos" e a lista completa abre num modal (o <dialog> nativo do navegador
// já fecha com Esc, prende o foco e escurece o fundo).
export function ListaComModal({
  titulo,
  itens,
  limite = 5,
}: {
  titulo: string;
  itens: ReactNode[];
  limite?: number;
}) {
  const t = useTranslations("GachaEstatisticas");
  const dialogo = useRef<HTMLDialogElement>(null);
  const idDoTitulo = useId();

  const lista = "flex flex-col gap-2";
  const temMais = itens.length > limite;

  function abrir() {
    const el = dialogo.current;
    if (el && !el.open) el.showModal();
  }

  function fechar() {
    dialogo.current?.close();
  }

  return (
    <>
      <ul className={lista}>{temMais ? itens.slice(0, limite) : itens}</ul>

      {temMais && (
        <>
          <button
            type="button"
            onClick={abrir}
            className="vidro min-h-11 w-fit rounded-full border border-luz px-[15px] text-[13px] font-semibold text-texto md:min-h-[34px]"
          >
            {t("verTodos", { n: itens.length })}
          </button>

          <dialog
            ref={dialogo}
            aria-labelledby={idDoTitulo}
            // Clique no fundo escurecido (fora do conteúdo) fecha o modal
            onClick={(evento) => {
              if (evento.target === evento.currentTarget) fechar();
            }}
            className="m-auto max-h-[85vh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-[24px] border border-luz bg-fundo/90 p-0 text-inherit backdrop-blur-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
          >
            <div className="flex max-h-[85vh] flex-col">
              <div className="flex items-center justify-between gap-3 border-b border-luz p-4">
                <h2 id={idDoTitulo} className="font-display text-xl">
                  {titulo}
                </h2>
                <button
                  type="button"
                  onClick={fechar}
                  className={classesDoBotao({ variante: "secundario" })}
                >
                  {t("fechar")}
                </button>
              </div>
              <ul className={`${lista} overflow-y-auto overscroll-contain p-4`}>
                {itens}
              </ul>
            </div>
          </dialog>
        </>
      )}
    </>
  );
}
