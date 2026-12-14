"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { definirSeguirFonte } from "@/lib/acoes-fontes";

export function BotaoSeguirFonte({
  fonteId,
  seguindo,
}: {
  fonteId: string;
  seguindo: boolean;
}) {
  // Os textos são os mesmos do botão de seguir pessoas
  const t = useTranslations("PerfilPublico");
  const tNoticias = useTranslations("Noticias");
  const [pendente, iniciar] = useTransition();
  // Mostra o novo estado na hora, antes de o servidor responder
  const [otimista, definirOtimista] = useOptimistic(seguindo);

  function alternar() {
    const querSeguir = !otimista;
    const idDoAviso = `seguir-fonte-${fonteId}`;

    iniciar(async () => {
      definirOtimista(querSeguir);
      toast.loading(t("avisoSalvando"), { id: idDoAviso });
      const resposta = await definirSeguirFonte(fonteId, querSeguir);

      if (!resposta.ok) {
        toast.error(t("avisoErroSeguir"), { id: idDoAviso });
        return;
      }
      toast.success(
        querSeguir ? tNoticias("avisoSeguindo") : t("avisoDeixouDeSeguir"),
        { id: idDoAviso },
      );
    });
  }

  return (
    <button
      type="button"
      onClick={alternar}
      disabled={pendente}
      aria-pressed={otimista}
      title={otimista ? t("deixarDeSeguir") : undefined}
      className={`min-h-11 rounded-full px-5 text-sm font-bold transition disabled:opacity-60 ${
        otimista
          ? "bg-cartao-2 text-texto"
          : "bg-primaria text-sobre-primaria"
      }`}
    >
      {otimista ? t("jaSeguindo") : t("seguir")}
    </button>
  );
}
