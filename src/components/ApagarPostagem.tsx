"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { apagarPostagem, apagarResposta } from "@/lib/acoes-postagens";
import { MenuPequeno } from "./MenuPequeno";

// Lixeira de uma publicação (ou de uma resposta). Pede confirmação: não dá para desfazer
export function ApagarPostagem({
  id,
  resposta = false,
}: {
  id: number;
  resposta?: boolean;
}) {
  const t = useTranslations("Comunidade");
  const [apagando, iniciar] = useTransition();

  function apagar() {
    iniciar(async () => {
      const apagarNoServidor = resposta ? apagarResposta : apagarPostagem;
      const resultado = await apagarNoServidor(id).catch(() => ({ ok: false }));
      if (resultado.ok) toast.success(t("apagado"));
      else toast.error(t("erro"));
    });
  }

  return (
    <MenuPequeno
      rotulo={t("apagar")}
      icone={<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />}
    >
      {(fechar) => (
        <>
          <p className="px-2 py-1 text-xs text-texto-suave">
            {t(resposta ? "apagarRespostaPergunta" : "apagarPergunta")}
          </p>
          <button
            type="button"
            onClick={apagar}
            disabled={apagando}
            className="min-h-10 rounded-full bg-primaria px-4 text-sm font-bold text-sobre-primaria disabled:opacity-60"
          >
            {t("apagarConfirmar")}
          </button>
          <button
            type="button"
            onClick={fechar}
            disabled={apagando}
            className="min-h-10 rounded-full bg-cartao-2 px-4 text-sm font-semibold"
          >
            {t("cancelar")}
          </button>
        </>
      )}
    </MenuPequeno>
  );
}
