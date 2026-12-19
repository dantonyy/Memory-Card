"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { removerDaBiblioteca } from "@/lib/acoes-biblioteca";
import { classesDoBotao } from "./ui/Botao";

export function RemoverDaBiblioteca({ gameId }: { gameId: number }) {
  const t = useTranslations("Jogo");
  const router = useRouter();
  // Pede confirmação antes de apagar: não dá para desfazer
  const [confirmando, setConfirmando] = useState(false);
  const [removendo, iniciar] = useTransition();

  function remover() {
    iniciar(async () => {
      const resultado = await removerDaBiblioteca(gameId).catch(() => ({
        ok: false,
      }));
      if (resultado.ok) {
        toast.success(t("removido"));
        router.refresh();
      } else {
        toast.error(t("erroSalvar"));
      }
    });
  }

  if (!confirmando) {
    return (
      <button
        type="button"
        onClick={() => setConfirmando(true)}
        className="min-h-11 self-start text-sm font-semibold text-texto-suave underline"
      >
        {t("remover")}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-white/[.07] bg-white/[.04] p-3">
      <p className="text-sm text-texto">{t("removerAviso")}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={remover}
          disabled={removendo}
          className={classesDoBotao({ variante: "primario" })}
        >
          {t("removerConfirmar")}
        </button>
        <button
          type="button"
          onClick={() => setConfirmando(false)}
          disabled={removendo}
          className={classesDoBotao()}
        >
          {t("cancelar")}
        </button>
      </div>
    </div>
  );
}
