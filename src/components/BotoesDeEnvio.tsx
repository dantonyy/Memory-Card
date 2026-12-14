"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { apagarEnvio, apoiarEnvio } from "@/lib/acoes-envios";

export function BotaoApoiar({
  id,
  apoiei,
  total,
  meu,
}: {
  id: number;
  apoiei: boolean;
  total: number;
  meu: boolean;
}) {
  const t = useTranslations("Envios");
  const [indo, iniciar] = useTransition();

  return (
    <button
      type="button"
      // No próprio envio o botão só mostra o total
      disabled={indo || meu}
      aria-pressed={apoiei}
      onClick={() =>
        iniciar(async () => {
          const resposta = await apoiarEnvio(id);
          if (!resposta.ok) toast.error(t("erro"));
        })
      }
      className={`h-9 rounded-full px-4 text-xs font-bold ${
        apoiei ? "bg-primaria text-sobre-primaria" : "bg-cartao-2 text-texto"
      }`}
    >
      {t(apoiei ? "apoiado" : "apoiar", { total })}
    </button>
  );
}

export function ApagarEnvio({ id }: { id: number }) {
  const t = useTranslations("Envios");
  const [apagando, iniciar] = useTransition();

  return (
    <button
      type="button"
      disabled={apagando}
      onClick={() => {
        if (!window.confirm(t("confirmarApagar"))) return;
        iniciar(async () => {
          const resposta = await apagarEnvio(id);
          if (!resposta.ok) toast.error(t("erro"));
        });
      }}
      className="h-9 rounded-full bg-cartao-2 px-4 text-xs font-semibold disabled:opacity-50"
    >
      {t("apagar")}
    </button>
  );
}
