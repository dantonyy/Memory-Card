"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { classesDoBotao } from "./ui/Botao";
import { salvarAtividade } from "@/lib/acoes-biblioteca";
import {
  COMECOS_DE_FRASE,
  EMOJIS_DE_SENTIMENTO,
  EVENTO_COMPARTILHAR,
  STATUS_COM_DATA,
  TAMANHO_DO_COMENTARIO,
  TAMANHO_DO_SENTIMENTO,
  type PedidoDeCompartilhar,
} from "@/lib/sentimentos";

const classeCampo =
  "rounded-controle border border-luz bg-vidro px-3 text-sm text-texto outline-none placeholder:text-texto-suave focus-visible:border-primaria focus-visible:ring-2 focus-visible:ring-primaria/30";

export function JanelaDeCompartilhar() {
  const [pedido, setPedido] = useState<PedidoDeCompartilhar | null>(null);

  useEffect(() => {
    function abrir(evento: Event) {
      setPedido((evento as CustomEvent<PedidoDeCompartilhar>).detail);
    }
    window.addEventListener(EVENTO_COMPARTILHAR, abrir);
    return () => window.removeEventListener(EVENTO_COMPARTILHAR, abrir);
  }, []);

  if (!pedido) return null;

  // A key limpa os campos a cada atividade nova
  return (
    <Formulario
      key={pedido.atividadeId}
      pedido={pedido}
      fechar={() => setPedido(null)}
    />
  );
}

function Formulario({
  pedido,
  fechar,
}: {
  pedido: PedidoDeCompartilhar;
  fechar: () => void;
}) {
  const t = useTranslations("Compartilhar");
  const tJogo = useTranslations("Jogo");
  const janela = useRef<HTMLDialogElement>(null);
  const [comeco, setComeco] = useState<string>(COMECOS_DE_FRASE[0]);
  const [emoji, setEmoji] = useState("");
  const [sentimento, setSentimento] = useState("");
  const [comentario, setComentario] = useState("");
  const [quando, setQuando] = useState("");
  const [erro, setErro] = useState(false);
  const [enviando, iniciar] = useTransition();

  const comData = STATUS_COM_DATA.includes(pedido.status);
  const pode = pedido.podeCompartilhar;
  // Sem nada para perguntar, a janela nem abre
  const temPergunta = pode || comData;
  // Hoje no fuso de quem está usando, no formato AAAA-MM-DD
  const hoje = new Date().toLocaleDateString("en-CA");

  useEffect(() => {
    if (janela.current && !janela.current.open) janela.current.showModal();
  }, []);

  function enviar(compartilhar: boolean) {
    // "Só salvar" sem data: não há nada para gravar
    if (!compartilhar && !quando) {
      fechar();
      return;
    }
    setErro(false);
    iniciar(async () => {
      const resultado = await salvarAtividade(pedido.atividadeId, {
        compartilhar,
        quando,
        comeco,
        emoji,
        sentimento,
        comentario,
      }).catch(() => ({ ok: false }));
      if (resultado.ok) {
        fechar();
        toast.success(t(compartilhar ? "enviado" : "salvo"));
      } else {
        setErro(true);
      }
    });
  }

  if (!temPergunta) return null;

  return (
    <dialog
      ref={janela}
      onClose={fechar}
      aria-labelledby="compartilhar-titulo"
      className="m-auto max-h-[90dvh] w-[min(92vw,24rem)] overflow-y-auto rounded-[24px] border border-luz bg-fundo/90 p-6 text-texto shadow-suave backdrop-blur-2xl backdrop:bg-black/60"
    >
      <form
        onSubmit={(evento) => {
          evento.preventDefault();
          enviar(pode);
        }}
        className="flex flex-col gap-3"
      >
        <div>
          <h2 id="compartilhar-titulo" className="font-display text-xl">
            {t(pode ? "titulo" : "tituloData")}
          </h2>
          <p className="text-sm text-texto-suave">
            {pedido.jogo} · {tJogo(`status.${pedido.status}`)}
          </p>
        </div>

        {comData && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold">{t("quando")}</span>
            <input
              type="date"
              value={quando}
              max={hoje}
              min="1970-01-01"
              onChange={(e) => setQuando(e.target.value)}
              className={`h-11 ${classeCampo}`}
            />
            <span className="text-xs text-texto-suave">{t("quandoAjuda")}</span>
          </label>
        )}

        {pode && (
          <>
          <div className="flex gap-2">
            <select
              value={comeco}
              onChange={(e) => setComeco(e.target.value)}
              aria-label={t("comecoRotulo")}
              className={`h-11 ${classeCampo}`}
            >
              {COMECOS_DE_FRASE.map((valor) => (
                <option key={valor} value={valor}>
                  {t(`comeco.${valor}`)}
                </option>
              ))}
            </select>
            <input
              value={sentimento}
              onChange={(e) => setSentimento(e.target.value)}
              maxLength={TAMANHO_DO_SENTIMENTO}
              aria-label={t("sentimentoRotulo")}
              placeholder={t("sentimentoExemplo")}
              className={`h-11 min-w-0 flex-1 ${classeCampo}`}
            />
          </div>

          <div role="group" aria-label={t("emojiRotulo")} className="grid grid-cols-6 gap-1.5">
            {EMOJIS_DE_SENTIMENTO.map((valor) => (
              <button
                key={valor}
                type="button"
                aria-pressed={emoji === valor}
                // Tocar de novo desmarca: o emoji é opcional
                onClick={() => setEmoji(emoji === valor ? "" : valor)}
                className={`h-11 rounded-xl border text-xl ${
                  emoji === valor
                    ? "border-primaria-clara/70 bg-primaria/25"
                    : "border-white/10 bg-white/[.04] hover:bg-white/[.07]"
                }`}
              >
                {valor}
              </button>
            ))}
          </div>

          <textarea
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            maxLength={TAMANHO_DO_COMENTARIO}
            rows={3}
            aria-label={t("comentarioRotulo")}
            placeholder={t("comentarioExemplo")}
            className={`resize-none py-2 ${classeCampo}`}
          />
          </>
        )}

        {erro && (
          <p role="alert" className="text-sm font-semibold text-perigo">
            {tJogo("erroSalvar")}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={enviando}
            className={classesDoBotao({ variante: "primario", className: "flex-1" })}
          >
            {t(pode ? "compartilhar" : "salvar")}
          </button>
          <button
            type="button"
            onClick={() => enviar(false)}
            disabled={enviando}
            className={classesDoBotao({ variante: "secundario" })}
          >
            {t(pode ? "soSalvar" : "agoraNao")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
