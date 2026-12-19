"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { denunciar } from "@/lib/acoes-moderacao";
import { MOTIVOS, type Motivo } from "@/lib/denuncias";
import { MenuPequeno } from "./MenuPequeno";

// Bandeira: abre os motivos; escolher um já envia
export function Denunciar({
  postId,
  replyId = null,
}: {
  postId: number;
  replyId?: number | null;
}) {
  const t = useTranslations("Comunidade");
  const [enviando, iniciar] = useTransition();

  function enviar(motivo: Motivo, fechar: () => void) {
    iniciar(async () => {
      const resultado = await denunciar(postId, replyId, motivo).catch(() => ({
        ok: false,
      }));
      fechar();
      if (resultado.ok) toast.success(t("denunciado"));
      else toast.error(t("erro"));
    });
  }

  return (
    <MenuPequeno
      rotulo={t("denunciar")}
      icone={<path d="M5 21V4M5 4h11l-2 4 2 4H5" />}
    >
      {(fechar) => (
        <>
          <p className="px-2 py-1 text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase">
            {t("denunciarMotivo")}
          </p>
          {MOTIVOS.map((motivo) => (
            <button
              key={motivo}
              type="button"
              disabled={enviando}
              onClick={() => enviar(motivo, fechar)}
              className="min-h-10 rounded-xl px-2 text-left text-sm font-semibold hover:bg-white/[.08] disabled:opacity-60"
            >
              {t(`motivo.${motivo}`)}
            </button>
          ))}
        </>
      )}
    </MenuPequeno>
  );
}
