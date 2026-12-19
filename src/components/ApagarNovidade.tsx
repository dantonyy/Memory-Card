"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { apagarNovidade } from "@/lib/acoes-novidades";
import { classesDoBotao } from "./ui/Botao";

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
      className={classesDoBotao({ tamanho: "compacto", className: "shrink-0" })}
    >
      {t("apagar")}
    </button>
  );
}
