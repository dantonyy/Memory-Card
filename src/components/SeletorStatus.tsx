"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { definirStatus, type StatusBiblioteca } from "@/lib/acoes-biblioteca";
import { EVENTO_COMPARTILHAR } from "@/lib/sentimentos";

const STATUS: StatusBiblioteca[] = [
  "WANT_TO_PLAY",
  "PLAYING",
  "PAUSED",
  "COMPLETED",
  "DROPPED",
  "SHELVED",
];

export function SeletorStatus({
  gameId,
  statusInicial,
}: {
  gameId: number;
  statusInicial: StatusBiblioteca | null;
}) {
  const t = useTranslations("Jogo");
  const [atual, setAtual] = useState<StatusBiblioteca | null>(statusInicial);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciarSalvamento] = useTransition();

  function escolher(status: StatusBiblioteca) {
    if (status === atual || salvando) return;
    setErro(null);
    iniciarSalvamento(async () => {
      const resultado = await definirStatus(gameId, status);
      if (resultado.ok) {
        setAtual(resultado.status);
        if (resultado.compartilhar) {
          window.dispatchEvent(
            new CustomEvent(EVENTO_COMPARTILHAR, {
              detail: resultado.compartilhar,
            }),
          );
        }
      } else {
        setErro(resultado.erro === "login" ? t("erroLogin") : t("erroSalvar"));
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        className="grid grid-cols-2 gap-2"
        role="group"
        aria-label={t("minhaBiblioteca")}
      >
        {STATUS.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={atual === status}
            disabled={salvando}
            onClick={() => escolher(status)}
            className={`inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-60 md:h-9 ${
              atual === status
                ? "border border-transparent bg-texto text-fundo"
                : "vidro border border-luz text-texto-suave hover:text-texto"
            }`}
          >
            {t(`status.${status}`)}
          </button>
        ))}
      </div>
      {erro && (
        <p role="alert" className="text-sm font-semibold text-perigo">
          {erro}
        </p>
      )}
    </div>
  );
}
