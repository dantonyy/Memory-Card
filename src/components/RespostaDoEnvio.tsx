"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { definirNoMural, responderEnvio } from "@/lib/acoes-envios";
import {
  ANDAMENTOS,
  TAMANHO_DA_RESPOSTA,
  TAMANHO_DA_VERSAO_DO_ENVIO,
  type Andamento,
} from "@/lib/envios";

export function RespostaDoEnvio({
  id,
  andamentoAtual,
  respostaAtual,
  versaoAtual,
  publico,
  oculto,
}: {
  id: number;
  andamentoAtual: Andamento;
  respostaAtual: string;
  versaoAtual: string;
  publico: boolean;
  oculto: boolean;
}) {
  const t = useTranslations("Envios");
  const [andamento, setAndamento] = useState(andamentoAtual);
  const [resposta, setResposta] = useState(respostaAtual);
  const [versao, setVersao] = useState(versaoAtual);
  const [salvando, iniciar] = useTransition();

  function executar(acao: () => Promise<{ ok: boolean }>) {
    iniciar(async () => {
      const resultado = await acao();
      if (resultado.ok) toast.success(t("salvo"));
      else toast.error(t("erro"));
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <textarea
        value={resposta}
        onChange={(e) => setResposta(e.target.value)}
        maxLength={TAMANHO_DA_RESPOSTA}
        rows={2}
        aria-label={t("resposta")}
        placeholder={t(publico ? "respostaPublica" : "respostaPrivada")}
        className="w-full rounded-xl border border-borda bg-cartao-2 px-4 py-3 text-sm text-texto"
      />
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={andamento}
          onChange={(e) => setAndamento(e.target.value as Andamento)}
          aria-label={t("campoAndamento")}
          className="h-11 rounded-full border border-borda bg-cartao-2 px-4 text-sm text-texto"
        >
          {ANDAMENTOS.map((opcao) => (
            <option key={opcao} value={opcao}>
              {t(`andamento.${opcao}`)}
            </option>
          ))}
        </select>
        {andamento === "DONE" && (
          <input
            value={versao}
            onChange={(e) => setVersao(e.target.value)}
            maxLength={TAMANHO_DA_VERSAO_DO_ENVIO}
            list="versoes-publicadas"
            aria-label={t("campoVersao")}
            placeholder={t("campoVersao")}
            className="h-11 w-44 rounded-full border border-borda bg-cartao-2 px-4 text-sm text-texto"
          />
        )}
        <button
          type="button"
          disabled={salvando}
          onClick={() =>
            executar(() => responderEnvio(id, andamento, resposta, versao))
          }
          className="h-11 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria disabled:opacity-50"
        >
          {t("salvar")}
        </button>
        {publico && (
          <button
            type="button"
            disabled={salvando}
            onClick={() => executar(() => definirNoMural(id, oculto))}
            className="h-11 rounded-full bg-cartao-2 px-5 text-sm font-semibold disabled:opacity-50"
          >
            {t(oculto ? "voltarAoMural" : "tirarDoMural")}
          </button>
        )}
      </div>
    </div>
  );
}
