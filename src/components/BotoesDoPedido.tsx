"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { responderPedido } from "@/lib/acoes-pedidos";
import { classesDoBotao } from "./ui/Botao";

// Aceitar ou recusar um pedido para seguir
export function BotoesDoPedido({
  seguidorId,
  nome,
}: {
  seguidorId: string;
  nome: string;
}) {
  const t = useTranslations("GerenciarSeguidores");
  const [pendente, iniciar] = useTransition();

  function responder(aceitar: boolean) {
    const idDoAviso = `pedido-${seguidorId}`;
    iniciar(async () => {
      toast.loading(t("salvando"), { id: idDoAviso });
      const resultado = await responderPedido(seguidorId, aceitar);
      if (!resultado.ok) {
        toast.error(t("erro"), { id: idDoAviso });
        return;
      }
      // Avisa o sino do topo para recontar os pedidos
      window.dispatchEvent(new Event("pedidos-mudaram"));
      toast.success(
        aceitar ? t("avisoAceito", { nome }) : t("avisoRecusado", { nome }),
        { id: idDoAviso },
      );
    });
  }

  return (
    <div className="flex shrink-0 gap-2">
      <button
        type="button"
        onClick={() => responder(true)}
        disabled={pendente}
        className={classesDoBotao({ variante: "primario", tamanho: "compacto" })}
      >
        {t("aceitar")}
      </button>
      <button
        type="button"
        onClick={() => responder(false)}
        disabled={pendente}
        className={classesDoBotao({ tamanho: "compacto" })}
      >
        {t("recusar")}
      </button>
    </div>
  );
}
