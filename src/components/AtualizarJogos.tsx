"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { atualizarJogosDoIgdb } from "@/lib/acoes-admin";
import { Botao } from "./ui/Botao";

export function AtualizarJogos() {
  const t = useTranslations("Admin");
  const [mensagem, setMensagem] = useState("");
  const [pendente, iniciar] = useTransition();

  function atualizar() {
    setMensagem(t("jogosProcurando"));
    iniciar(async () => {
      try {
        // Pede um lote por vez até terminar
        for (;;) {
          const resposta = await atualizarJogosDoIgdb();
          if (!resposta.ok) break;
          const { atualizados, alterados, total, falhas, terminou } =
            resposta.progresso;
          if (terminou) {
            setMensagem(t("jogosPronto", { atualizados, alterados, falhas }));
            return;
          }
          setMensagem(t("jogosAndamento", { atualizados, alterados, total }));
        }
      } catch {
        // Queda de conexão ou tempo esgotado: o progresso já está salvo
      }
      setMensagem(t("jogosErro"));
    });
  }

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <p role="status" className="text-sm text-texto-suave">
        {mensagem}
      </p>
      <Botao
        variante="primario"
        onClick={atualizar}
        disabled={pendente}
        className="shrink-0 md:ml-auto"
      >
        {t("atualizar")}
      </Botao>
    </div>
  );
}
