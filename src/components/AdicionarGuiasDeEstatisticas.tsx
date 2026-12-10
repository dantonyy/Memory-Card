"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { definirGuiaDeEstatisticas } from "@/lib/acoes-estatisticas";

export type JogoDoModal = {
  jogo: string;
  nome: string;
  // Já é uma guia da aba?
  ativo: boolean;
  // O painel de estatísticas deste jogo já existe?
  comPainel: boolean;
};

// Botão "+" das guias de Estatísticas e a janela para escolher os jogos
export function AdicionarGuiasDeEstatisticas({
  jogos,
}: {
  jogos: JogoDoModal[];
}) {
  const t = useTranslations("GuiasEstatisticas");
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  function alternar(item: JogoDoModal) {
    setErro(false);
    iniciar(async () => {
      const resultado = await definirGuiaDeEstatisticas(item.jogo, !item.ativo);
      if (resultado.ok) {
        router.refresh();
      } else {
        setErro(true);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-2xl border border-dashed border-borda px-4 text-sm font-semibold text-primaria-clara"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        {t("adicionar")}
      </button>

      <dialog
        ref={dialogo}
        onClick={(evento) => {
          // Clique no fundo escuro fecha a janela
          if (evento.target === evento.currentTarget) dialogo.current?.close();
        }}
        className="m-auto w-[min(92vw,28rem)] rounded-cartao bg-cartao p-5 text-texto shadow-suave backdrop:bg-black/60"
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-xl font-bold">{t("titulo")}</h2>
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className="min-h-11 rounded-full bg-cartao-2 px-4 text-sm font-semibold"
            >
              {t("fechar")}
            </button>
          </div>

          <p className="text-sm text-texto-suave">{t("ajuda")}</p>

          {jogos.length === 0 ? (
            <p className="text-sm text-texto-suave">{t("semJogos")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {jogos.map((item) => (
                <li
                  key={item.jogo}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-cartao-2 px-3 py-2"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-semibold">{item.nome}</span>
                    {!item.comPainel && (
                      <span className="text-xs text-texto-suave">
                        {t("emBreve")}
                      </span>
                    )}
                    {item.ativo && item.comPainel && (
                      <span className="text-xs text-texto-suave">
                        {t("naAba")}
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => alternar(item)}
                    disabled={pendente}
                    className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold disabled:opacity-60 ${
                      item.ativo
                        ? "border border-borda text-texto"
                        : "bg-primaria text-sobre-primaria"
                    }`}
                  >
                    {item.ativo ? t("removerJogo") : t("adicionarJogo")}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {erro && (
            <p role="alert" className="text-xs font-semibold text-destaque">
              {t("erro")}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
