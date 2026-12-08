"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, type ReactNode } from "react";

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
            className="w-fit rounded-full bg-cartao-2 px-4 py-2 text-sm font-semibold"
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
            className="m-auto max-h-[85vh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-cartao border-0 bg-cartao p-0 text-inherit shadow-suave backdrop:bg-black/60"
          >
            <div className="flex max-h-[85vh] flex-col">
              <div className="flex items-center justify-between gap-3 border-b border-cartao-2 p-4">
                <h2 id={idDoTitulo} className="font-display text-xl font-bold">
                  {titulo}
                </h2>
                <button
                  type="button"
                  onClick={fechar}
                  className="rounded-full bg-cartao-2 px-4 py-2 text-sm font-semibold"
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
