"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { enviarMensagem } from "@/lib/acoes-envios";
import {
  TAMANHO_DA_PAGINA,
  TAMANHO_DO_ENVIO,
  TIPOS_DE_ENVIO,
  type TipoDeEnvio,
} from "@/lib/envios";
import { Botao } from "./ui/Botao";
import { classeCampo } from "./ui/estilos";

const CAMPO = `${classeCampo} w-full min-w-0`;

export function FormularioDeEnvio() {
  const t = useTranslations("Envios");
  const [tipo, setTipo] = useState<TipoDeEnvio>("SUGGESTION");
  const [texto, setTexto] = useState("");
  const [pagina, setPagina] = useState("");
  const [publico, setPublico] = useState(false);
  const [enviando, iniciar] = useTransition();
  const bug = tipo === "BUG";

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!texto.trim()) return;
    iniciar(async () => {
      const resposta = await enviarMensagem(tipo, texto, pagina, publico);
      if (!resposta.ok) {
        toast.error(t(resposta.muitos ? "muitos" : "erro"));
        return;
      }
      toast.success(t("enviado"));
      setTexto("");
      setPagina("");
      setPublico(false);
    });
  }

  return (
    <form
      onSubmit={enviar}
      className="flex flex-col gap-4 vidro rounded-[20px] border border-luz p-4 md:p-6"
    >
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm font-semibold">{t("qualTipo")}</legend>
        {TIPOS_DE_ENVIO.map((opcao) => (
          <label
            key={opcao}
            className={`inline-flex h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold has-focus-visible:outline-2 md:h-9 ${
              tipo === opcao
                ? "border border-transparent bg-texto text-fundo"
                : "vidro border border-luz text-texto-suave hover:text-texto"
            }`}
          >
            <input
              type="radio"
              name="tipo"
              value={opcao}
              checked={tipo === opcao}
              onChange={() => setTipo(opcao)}
              className="sr-only"
            />
            {t(`tipo.${opcao}`)}
          </label>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
        {t(`pergunta.${tipo}`)}
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={TAMANHO_DO_ENVIO}
          rows={5}
          className={`${CAMPO} h-auto py-3`}
        />
      </label>

      {bug ? (
        <>
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
            {t("campoPagina")}
            <input
              value={pagina}
              onChange={(e) => setPagina(e.target.value)}
              maxLength={TAMANHO_DA_PAGINA}
              placeholder={t("dicaPagina")}
              className={`${CAMPO}`}
            />
          </label>
          <p className="text-xs text-texto-suave">{t("bugPrivado")}</p>
        </>
      ) : (
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={publico}
            onChange={(e) => setPublico(e.target.checked)}
            className="mt-0.5 size-5 shrink-0"
          />
          <span>
            <span className="block font-semibold">{t("publicar")}</span>
            <span className="block text-xs text-texto-suave">
              {t("publicarAjuda")}
            </span>
          </span>
        </label>
      )}

      <Botao variante="primario"
        type="submit"
        disabled={!texto.trim() || enviando}
        className="self-start"
      >
        {t("enviar")}
      </Botao>
    </form>
  );
}
