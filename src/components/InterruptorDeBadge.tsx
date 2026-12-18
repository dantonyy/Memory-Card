"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { definirBadgeNoPerfil } from "@/lib/acoes-conquistas";
import type { ChaveDaConquista } from "@/lib/conquistas";

export function InterruptorDeBadge({
  chave,
  nome,
  visivel,
}: {
  chave: ChaveDaConquista;
  nome: string;
  visivel: boolean;
}) {
  const t = useTranslations("Conquistas");
  const router = useRouter();
  const [ligado, setLigado] = useState(visivel);
  const [pendente, iniciar] = useTransition();

  function alternar() {
    const novo = !ligado;
    // Muda na hora; se o servidor recusar, volta
    setLigado(novo);
    iniciar(async () => {
      const resultado = await definirBadgeNoPerfil(chave, novo).catch(() => ({
        ok: false,
      }));
      if (resultado.ok) {
        router.refresh();
      } else {
        setLigado(!novo);
        toast.error(t("erroAoSalvar"));
      }
    });
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={t("mostrarBadge", { nome })}
      onClick={alternar}
      disabled={pendente}
      className="flex min-h-11 items-center gap-2 self-center text-xs text-texto-suave disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className={`flex h-6 w-10 items-center rounded-full p-1 transition-colors ${
          ligado ? "justify-end bg-primaria" : "justify-start bg-white/20"
        }`}
      >
        <span className="size-4 rounded-full bg-white shadow" />
      </span>
      {t("mostrarNoPerfil")}
    </button>
  );
}
