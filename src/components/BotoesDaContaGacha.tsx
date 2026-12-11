"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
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

  // Aviso de "carregando" que vira sucesso ou erro quando termina
  function atualizar() {
    const aviso = toast.loading(t("avisoAtualizando"));
    iniciar(async () => {
      try {
        const resultado = await atualizarContaEnka(id);
        if (resultado.ok) {
          toast.success(t("avisoAtualizada"), { id: aviso });
        } else {
          toast.error(textoDoErro(resultado), { id: aviso, duration: 10000 });
        }
      } catch {
        toast.error(t("avisoFalha"), { id: aviso, duration: 10000 });
      }
    });
  }

  function remover() {
    const aviso = toast.loading(t("avisoRemovendo"));
    iniciar(async () => {
      try {
        const resultado = await removerContaGacha(id);
        if (resultado.ok) {
          toast.success(t("avisoRemovida"), { id: aviso });
        } else {
          setConfirmando(false);
          toast.error(textoDoErro(resultado), { id: aviso, duration: 10000 });
        }
      } catch {
        setConfirmando(false);
        toast.error(t("avisoFalha"), { id: aviso, duration: 10000 });
      }
    });
  }

  return (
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
  );
}
