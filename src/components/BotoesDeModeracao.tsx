"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { moderar } from "@/lib/acoes-moderacao";

export function BotoesDeModeracao({
  postId,
  replyId,
  oculto = false,
}: {
  postId: number;
  replyId: number | null;
  oculto?: boolean;
}) {
  const t = useTranslations("Moderacao");
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, iniciar] = useTransition();

  function decidir(decisao: "OCULTAR" | "MANTER" | "RESTAURAR") {
    iniciar(async () => {
      const resultado = await moderar(postId, replyId, decisao).catch(() => ({
        ok: false,
      }));
      setConfirmando(false);
      if (resultado.ok) toast.success(t(`feito.${decisao}`));
      else toast.error(t("erro"));
    });
  }

  const principal =
    "min-h-11 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria disabled:opacity-60";
  const secundario =
    "min-h-11 rounded-full bg-cartao-2 px-5 text-sm font-semibold disabled:opacity-60";

  if (oculto) {
    return (
      <button
        type="button"
        disabled={enviando}
        onClick={() => decidir("RESTAURAR")}
        className={`${secundario} self-start`}
      >
        {t("restaurar")}
      </button>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={enviando}
        onClick={() =>
          confirmando ? decidir("OCULTAR") : setConfirmando(true)
        }
        className={principal}
      >
        {t(confirmando ? "ocultarConfirmar" : "ocultar")}
      </button>
      <button
        type="button"
        disabled={enviando}
        onClick={() => decidir("MANTER")}
        className={secundario}
      >
        {t("manter")}
      </button>
    </div>
  );
}
