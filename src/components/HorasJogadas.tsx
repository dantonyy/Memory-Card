"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { definirHoras } from "@/lib/acoes-biblioteca";
import { IconeDoServico } from "./IconeDoServico";

export function HorasJogadas({
  gameId,
  minutosIniciais,
  viaSteam,
  estimativaInicial,
  minutosVerificados,
}: {
  gameId: number;
  minutosIniciais: number;
  // O número atual veio da importação da Steam
  viaSteam: boolean;
  estimativaInicial: boolean;
  // Confirmados pela Steam (0 = nada confirmado)
  minutosVerificados: number;
}) {
  const t = useTranslations("Jogo");
  const format = useFormatter();

  // Sem separador de milhar, para o texto voltar a ser um número ao salvar
  const textoInicial =
    minutosIniciais > 0
      ? format.number(minutosIniciais / 60, {
          maximumFractionDigits: 1,
          useGrouping: false,
        })
      : "";

  const [texto, setTexto] = useState(textoInicial);
  const [estimativa, setEstimativa] = useState(estimativaInicial);
  // O que está salvo, para saber se há algo novo para salvar
  const [salvoTexto, setSalvoTexto] = useState(textoInicial);
  const [salvoEstimativa, setSalvoEstimativa] = useState(estimativaInicial);
  const [daSteam, setDaSteam] = useState(viaSteam);
  const [erro, setErro] = useState<string | null>(null);
  const [mostrarSalvo, setMostrarSalvo] = useState(false);
  const [salvando, iniciarSalvamento] = useTransition();

  const alterado = texto !== salvoTexto || estimativa !== salvoEstimativa;

  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!alterado || salvando) return;

    // Aceita "12,5" e "12.5"; vazio vale zero
    const limpo = texto.trim().replace(",", ".");
    const horas = limpo === "" ? 0 : Number(limpo);
    if (!Number.isFinite(horas) || horas < 0 || horas > 99_999) {
      setMostrarSalvo(false);
      setErro(t("horasInvalido"));
      return;
    }

    setErro(null);
    iniciarSalvamento(async () => {
      const resultado = await definirHoras(
        gameId,
        Math.round(horas * 60),
        estimativa,
      );
      if (resultado.ok) {
        setSalvoTexto(texto);
        setSalvoEstimativa(estimativa);
        setDaSteam(false); // quem digita vira a fonte
        setMostrarSalvo(true);
      } else {
        setMostrarSalvo(false);
        setErro(resultado.erro === "login" ? t("erroLogin") : t("erroSalvar"));
      }
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-texto-suave">
        {t("horasJogadas")}
      </p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            inputMode="decimal"
            value={texto}
            placeholder="0"
            aria-label={t("horasCampo")}
            onChange={(evento) => {
              setTexto(evento.target.value);
              setMostrarSalvo(false);
              setErro(null);
            }}
            className="h-10 w-28 rounded-full bg-cartao-2 px-4 text-sm font-semibold text-texto outline-none placeholder:text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria"
          />
          <span className="text-sm font-semibold text-texto-suave">h</span>
        </div>

        <label className="flex items-center gap-2 text-sm font-semibold text-texto">
          <input
            type="checkbox"
            checked={estimativa}
            onChange={(evento) => {
              setEstimativa(evento.target.checked);
              setMostrarSalvo(false);
            }}
            className="size-4 accent-primaria"
          />
          {t("horasEstimativa")}
        </label>

        <button
          type="submit"
          disabled={!alterado || salvando}
          className="h-10 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria disabled:opacity-50"
        >
          {t("horasSalvar")}
        </button>

        {mostrarSalvo && !alterado && (
          <span role="status" className="text-sm font-semibold text-menta">
            {t("horasSalvo")}
          </span>
        )}
      </div>

      {/* Total confirmado pela Steam: fica visível mesmo depois de editar à mão */}
      {minutosVerificados > 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-borda bg-cartao-2 px-4 py-3">
          <IconeDoServico servico="steam" altura={24} />
          <span className="min-w-0 flex-1 text-sm font-semibold">
            {t("horasVerificadas")}
          </span>
          <span className="font-display text-lg font-bold whitespace-nowrap">
            {format.number(minutosVerificados / 60, {
              maximumFractionDigits: 1,
            })}{" "}
            h
          </span>
        </div>
      ) : (
        daSteam &&
        !alterado && (
          <p className="text-xs text-texto-suave">{t("horasDaSteam")}</p>
        )
      )}

      {erro && (
        <p role="alert" className="text-sm font-semibold text-destaque">
          {erro}
        </p>
      )}
    </form>
  );
}
