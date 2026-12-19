"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { desvincularDiscord, desvincularSteam } from "@/lib/acoes-conexoes";
import { classesDoBotao } from "./ui/Botao";

export function BotaoDesvincular({
  provedor,
}: {
  provedor: "steam" | "discord";
}) {
  const t = useTranslations("Conexoes");
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [pendente, iniciar] = useTransition();

  function desvincular() {
    const aviso = toast.loading(t("desvinculando"));

    iniciar(async () => {
      try {
        const resultado =
          provedor === "steam"
            ? await desvincularSteam()
            : await desvincularDiscord();

        if (resultado.ok) {
          toast.success(
            provedor === "steam"
              ? t("desvinculadaSteam")
              : t("desvinculadaDiscord"),
            { id: aviso },
          );
          router.refresh();
          return;
        }

        setConfirmando(false);
        toast.error(
          resultado.erro === "ultimo" ? t("erroUltimo") : t("erroDesvincular"),
          { id: aviso, duration: 8000 },
        );
      } catch {
        setConfirmando(false);
        toast.error(t("erroDesvincular"), { id: aviso, duration: 8000 });
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      {confirmando ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{t("certeza")}</span>
          <button
            type="button"
            onClick={desvincular}
            disabled={pendente}
            className={classesDoBotao({ variante: "primario", tamanho: "compacto" })}
          >
            {pendente ? t("desvinculando") : t("confirmar")}
          </button>
          <button
            type="button"
            onClick={() => setConfirmando(false)}
            disabled={pendente}
            className={classesDoBotao({ tamanho: "compacto" })}
          >
            {t("cancelar")}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmando(true)}
          className={classesDoBotao({ tamanho: "compacto", className: "w-fit text-perigo" })}
        >
          {t("desvincular")}
        </button>
      )}
    </div>
  );
}
