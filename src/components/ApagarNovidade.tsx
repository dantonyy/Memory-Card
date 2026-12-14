"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { apagarNovidade } from "@/lib/acoes-novidades";

export function ApagarNovidade({ id }: { id: number }) {
  const t = useTranslations("Novidades");
  const [apagando, iniciar] = useTransition();

  return (
    <button
      type="button"
      disabled={apagando}
      onClick={() => {
        if (!window.confirm(t("confirmarApagar"))) return;
        iniciar(async () => {
          const resposta = await apagarNovidade(id);
          if (!resposta.ok) toast.error(t("erro"));
        });
      }}
      className="h-9 shrink-0 rounded-full bg-cartao-2 px-4 text-xs font-semibold disabled:opacity-50"
    >
      {t("apagar")}
    </button>
  );
}
