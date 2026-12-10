"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import {
  definirDestaque,
  definirPrivacidadeDoDestaque,
} from "@/lib/acoes-destaques";
import { CadeadoDePrivacidade } from "./CadeadoDePrivacidade";

export type OpcaoDeDestaque = {
  tipo: string;
  titulo: string;
  descricao: string;
  // Já está fixado?
  ativo: boolean;
  // Se está fixado, é público?
  publico: boolean;
  // Dá para fixar? (cards de Genshin pedem uma conta de Genshin conectada)
  disponivel: boolean;
};

// Quadradinho "+" ao lado dos números do perfil e a janela para fixar,
// soltar e escolher a privacidade de cada card
export function AdicionarDestaques({ opcoes }: { opcoes: OpcaoDeDestaque[] }) {
  const t = useTranslations("Destaques");
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  function alternar(opcao: OpcaoDeDestaque) {
    setErro(false);
    iniciar(async () => {
      const resultado = await definirDestaque(opcao.tipo, !opcao.ativo);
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
        title={t("adicionar")}
        aria-label={t("adicionar")}
        className="flex min-h-[72px] min-w-[72px] items-center justify-center rounded-2xl border border-dashed border-borda text-primaria-clara"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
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

          <ul className="flex flex-col gap-2">
            {opcoes.map((opcao) => (
              <li
                key={opcao.tipo}
                className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-cartao-2 px-3 py-2"
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-sm font-semibold">{opcao.titulo}</span>
                  <span className="text-xs text-texto-suave">
                    {opcao.disponivel ? opcao.descricao : t("exigeGenshin")}
                  </span>
                  {opcao.ativo && (
                    <CadeadoDePrivacidade
                      publico={opcao.publico}
                      acao={(publico) =>
                        definirPrivacidadeDoDestaque(opcao.tipo, publico)
                      }
                      rotulo={opcao.titulo}
                    />
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => alternar(opcao)}
                  disabled={pendente || (!opcao.disponivel && !opcao.ativo)}
                  className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold disabled:opacity-60 ${
                    opcao.ativo
                      ? "border border-borda text-texto"
                      : "bg-primaria text-sobre-primaria"
                  }`}
                >
                  {opcao.ativo ? t("desafixar") : t("fixar")}
                </button>
              </li>
            ))}
          </ul>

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
