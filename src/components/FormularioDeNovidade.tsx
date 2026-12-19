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
import { Botao } from "./ui/Botao";
import { classeCampo } from "./ui/estilos";

const CAMPO = `${classeCampo} w-full min-w-0`;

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
      className="flex flex-col gap-3 vidro rounded-[20px] border border-luz p-4 md:p-6"
    >
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
        {t("campoVersao")}
        <input
          value={versao}
          onChange={(e) => setVersao(e.target.value)}
          maxLength={TAMANHO_DA_VERSAO}
          placeholder="1.1"
          className={`${CAMPO} min-h-11 md:max-w-40`}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
        {t("campoTitulo")}
        <input
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={TAMANHO_DO_TITULO}
          className={`${CAMPO}`}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
        {t("campoTexto")}
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={TAMANHO_DAS_NOVIDADES}
          rows={6}
          className={`${CAMPO} h-auto py-3`}
        />
      </label>
      <Botao variante="primario"
        type="submit"
        disabled={!completo || enviando}
        className="self-start"
      >
        {t("publicar")}
      </Botao>
    </form>
  );
}
