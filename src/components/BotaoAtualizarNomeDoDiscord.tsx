"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { classesDoBotao } from "./ui/Botao";
import { atualizarNomeDoDiscord } from "@/lib/acoes-discord";

export function BotaoAtualizarNomeDoDiscord({ temNome }: { temNome: boolean }) {
  const t = useTranslations("Conexoes");
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState(false);

  function aoClicar() {
    setErro(false);
    iniciar(async () => {
      const resultado = await atualizarNomeDoDiscord();
      if (!resultado.ok) {
        setErro(true);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={aoClicar}
        disabled={pendente}
        className={classesDoBotao({ tamanho: "compacto" })}
      >
        {pendente
          ? t("discordNomeBuscando")
          : temNome
            ? t("discordNomeAtualizar")
            : t("discordNomeBuscar")}
      </button>

      {erro && (
        <p role="alert" className="text-sm text-perigo">
          {t("discordNomeErro")}
        </p>
      )}
    </div>
  );
}
