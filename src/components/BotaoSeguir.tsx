"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { definirSeguir } from "@/lib/acoes-seguir";

// NENHUM = não sigo; PENDENTE = pedi e espero aprovação; SEGUINDO = já sigo
export type EstadoDoSeguir = "NENHUM" | "PENDENTE" | "SEGUINDO";

export function BotaoSeguir({
  alvoId,
  estado,
  alvoPrivado,
}: {
  alvoId: string;
  estado: EstadoDoSeguir;
  // Perfil privado: seguir vira "pedir para seguir"
  alvoPrivado: boolean;
}) {
  const t = useTranslations("PerfilPublico");
  const [pendente, iniciar] = useTransition();
  const [otimista, definirOtimista] = useOptimistic(estado);

  function alternar() {
    // Quem já segue ou já pediu, ao clicar, desfaz. Quem não segue, segue ou pede.
    const querSeguir = otimista === "NENHUM";
    const proximo: EstadoDoSeguir = !querSeguir
      ? "NENHUM"
      : alvoPrivado
        ? "PENDENTE"
        : "SEGUINDO";
    const idDoAviso = `seguir-${alvoId}`;

    iniciar(async () => {
      definirOtimista(proximo);
      toast.loading(t("avisoSalvando"), { id: idDoAviso });
      const resposta = await definirSeguir(alvoId, querSeguir);

      if (!resposta.ok) {
        toast.error(t("avisoErroSeguir"), { id: idDoAviso });
        return;
      }
      const texto =
        resposta.estado === "PENDENTE"
          ? t("avisoPedidoEnviado")
          : resposta.estado === "SEGUINDO"
            ? t("avisoSeguindo")
            : otimista === "PENDENTE"
              ? t("avisoPedidoCancelado")
              : t("avisoDeixouDeSeguir");
      toast.success(texto, { id: idDoAviso });
    });
  }

  const textos = {
    NENHUM: alvoPrivado ? t("pedirParaSeguir") : t("seguir"),
    PENDENTE: t("pedidoEnviado"),
    SEGUINDO: t("jaSeguindo"),
  } as const;

  return (
    <button
      type="button"
      onClick={alternar}
      disabled={pendente}
      aria-pressed={otimista !== "NENHUM"}
      title={
        otimista === "SEGUINDO"
          ? t("deixarDeSeguir")
          : otimista === "PENDENTE"
            ? t("cancelarPedido")
            : undefined
      }
      className={
        otimista === "NENHUM"
          ? "rounded-full bg-primaria px-5 py-2 font-semibold text-sobre-primaria transition disabled:opacity-60"
          : "rounded-full bg-cartao-2 px-5 py-2 font-semibold text-texto transition disabled:opacity-60"
      }
    >
      {textos[otimista]}
    </button>
  );
}
