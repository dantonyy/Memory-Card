"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { publicarNovidade } from "@/lib/acoes-novidades";
import {
  TAMANHO_DAS_NOVIDADES,
  TAMANHO_DA_VERSAO,
  TAMANHO_DO_TITULO,
} from "@/lib/novidades";

const CAMPO =
  "w-full min-w-0 rounded-xl border border-borda bg-cartao-2 px-4 text-sm text-texto";

export function FormularioDeNovidade() {
  const t = useTranslations("Novidades");
  const [versao, setVersao] = useState("");
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [enviando, iniciar] = useTransition();
  const completo = versao.trim() && titulo.trim() && texto.trim();

  function publicar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!completo || !window.confirm(t("confirmarPublicar"))) return;
    iniciar(async () => {
      const resposta = await publicarNovidade(versao, titulo, texto);
      if (!resposta.ok) {
        toast.error(t("erro"));
        return;
      }
      toast.success(t("publicada"));
      setVersao("");
      setTitulo("");
      setTexto("");
    });
  }

  return (
    <form
      onSubmit={publicar}
      className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:p-6"
    >
      <label className="flex flex-col gap-1 text-sm font-semibold">
        {t("campoVersao")}
        <input
          value={versao}
          onChange={(e) => setVersao(e.target.value)}
          maxLength={TAMANHO_DA_VERSAO}
          placeholder="1.1"
          className={`${CAMPO} min-h-11 md:max-w-40`}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        {t("campoTitulo")}
        <input
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={TAMANHO_DO_TITULO}
          className={`${CAMPO} min-h-11`}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        {t("campoTexto")}
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={TAMANHO_DAS_NOVIDADES}
          rows={6}
          className={`${CAMPO} py-3`}
        />
      </label>
      <button
        type="submit"
        disabled={!completo || enviando}
        className="min-h-11 self-start rounded-full bg-primaria px-6 text-sm font-bold text-sobre-primaria disabled:opacity-50"
      >
        {t("publicar")}
      </button>
    </form>
  );
}
