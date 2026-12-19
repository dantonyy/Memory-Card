"use client";

import { useRef, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { removerSeguidor } from "@/lib/acoes-pedidos";
import { classesDoBotao } from "./ui/Botao";

// Remover uma pessoa dos meus seguidores, com confirmação (janela nativa <dialog>)
export function BotaoRemoverSeguidor({
  seguidorId,
  nome,
}: {
  seguidorId: string;
  nome: string;
}) {
  const t = useTranslations("GerenciarSeguidores");
  const janela = useRef<HTMLDialogElement>(null);
  const [pendente, iniciar] = useTransition();

  function confirmar() {
    janela.current?.close();
    const idDoAviso = `remover-${seguidorId}`;
    iniciar(async () => {
      toast.loading(t("salvando"), { id: idDoAviso });
      const resultado = await removerSeguidor(seguidorId);
      if (!resultado.ok) {
        toast.error(t("erro"), { id: idDoAviso });
        return;
      }
      toast.success(t("avisoRemovido", { nome }), { id: idDoAviso });
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => janela.current?.showModal()}
        disabled={pendente}
        className={classesDoBotao({ tamanho: "compacto", className: "shrink-0" })}
      >
        {pendente ? t("removendo") : t("remover")}
      </button>

      <dialog
        ref={janela}
        aria-labelledby={`remover-titulo-${seguidorId}`}
        className="m-auto w-[min(92vw,26rem)] rounded-[24px] border border-luz bg-fundo/90 backdrop-blur-2xl p-6 text-texto shadow-suave backdrop:bg-black/60"
      >
        <h3
          id={`remover-titulo-${seguidorId}`}
          className="font-display text-xl font-semibold"
        >
          {t("removerTitulo")}
        </h3>
        <p className="mt-2 text-sm text-texto-suave">
          {t("removerTexto", { nome })}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => janela.current?.close()}
            className={classesDoBotao({ tamanho: "compacto" })}
          >
            {t("cancelar")}
          </button>
          <button
            type="button"
            onClick={confirmar}
            className={classesDoBotao({ variante: "primario", tamanho: "compacto" })}
          >
            {t("confirmarRemover")}
          </button>
        </div>
      </dialog>
    </>
  );
}
