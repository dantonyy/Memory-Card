"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { atualizarContaEnka, removerContaGacha } from "@/lib/acoes-gacha";
import { useTextoDoErroGacha } from "./useTextoDoErroGacha";

const classeDoBotao =
  "h-10 rounded-full bg-cartao-2 px-4 text-sm font-semibold text-texto disabled:opacity-60";

export function BotoesDaContaGacha({
  id,
  atualizavel,
}: {
  id: number;
  // só as contas consultadas no Enka podem ser atualizadas
  atualizavel: boolean;
}) {
  const t = useTranslations("Gacha");
  const textoDoErro = useTextoDoErroGacha();
  const [pendente, iniciar] = useTransition();
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  function atualizar() {
    setErro(null);
    iniciar(async () => {
      const resultado = await atualizarContaEnka(id);
      if (!resultado.ok) setErro(textoDoErro(resultado));
    });
  }

  function remover() {
    setErro(null);
    iniciar(async () => {
      const resultado = await removerContaGacha(id);
      if (!resultado.ok) {
        setErro(textoDoErro(resultado));
        setConfirmando(false);
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {atualizavel && !confirmando && (
          <button
            type="button"
            onClick={atualizar}
            disabled={pendente}
            className={classeDoBotao}
          >
            {pendente ? t("aguarde") : t("atualizar")}
          </button>
        )}

        {confirmando ? (
          <>
            <button
              type="button"
              onClick={remover}
              disabled={pendente}
              className={`${classeDoBotao} text-destaque`}
            >
              {pendente ? t("aguarde") : t("confirmarRemover")}
            </button>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              disabled={pendente}
              className={classeDoBotao}
            >
              {t("cancelar")}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmando(true)}
            disabled={pendente}
            className={classeDoBotao}
          >
            {t("remover")}
          </button>
        )}
      </div>

      {erro && (
        <p role="alert" className="text-xs font-semibold text-destaque">
          {erro}
        </p>
      )}
    </div>
  );
}
