"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { definirPrivacidadeDoHistorico } from "@/lib/acoes-privacidade-gacha";

export function AlternarPrivacidadeHistorico({
  contaId,
  publico,
}: {
  contaId: number;
  publico: boolean;
}) {
  const t = useTranslations("GachaEstatisticas");
  const router = useRouter();
  const [pendente, iniciar] = useTransition();

  function alternar() {
    iniciar(async () => {
      await definirPrivacidadeDoHistorico(contaId, !publico);
      // Recarrega os dados da página para mostrar o novo estado
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={alternar}
      disabled={pendente}
      className="w-fit rounded-full bg-cartao-2 px-4 py-2 text-sm font-semibold disabled:opacity-60"
    >
      {publico ? t("tornarPrivado") : t("tornarPublico")}
    </button>
  );
}
