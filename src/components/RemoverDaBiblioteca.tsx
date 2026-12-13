"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { removerDaBiblioteca } from "@/lib/acoes-biblioteca";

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
    <div className="flex flex-col gap-2 rounded-xl border border-borda p-3">
      <p className="text-sm text-texto">{t("removerAviso")}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={remover}
          disabled={removendo}
          className="min-h-11 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria disabled:opacity-60"
        >
          {t("removerConfirmar")}
        </button>
        <button
          type="button"
          onClick={() => setConfirmando(false)}
          disabled={removendo}
          className="min-h-11 rounded-full bg-cartao-2 px-5 text-sm font-semibold text-texto"
        >
          {t("cancelar")}
        </button>
      </div>
    </div>
  );
}
