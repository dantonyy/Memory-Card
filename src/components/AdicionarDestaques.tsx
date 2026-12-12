"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import {
  definirDestaque,
  definirPrivacidadeDoDestaque,
  reordenarDestaques,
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
  // Dá para fixar? (cada card pede uma conta ou um histórico)
  disponivel: boolean;
  // O que falta, quando não dá
  exigencia: string;
};

// Quadradinho "+" ao lado dos números do perfil e a janela para fixar,
// soltar e escolher a privacidade de cada card
export function AdicionarDestaques({ opcoes }: { opcoes: OpcaoDeDestaque[] }) {
  const t = useTranslations("Destaques");
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  // Ordem dos fixados na tela. Muda na hora ao arrastar, antes de salvar.
  const fixados = opcoes.filter((o) => o.ativo).map((o) => o.tipo);
  const chave = fixados.join();
  const [local, setLocal] = useState({ chave, ordem: fixados });
  // Se o servidor mandou uma lista nova, ela vale (ajuste durante a renderização)
  if (local.chave !== chave) setLocal({ chave, ordem: fixados });
  const [arrastando, setArrastando] = useState<string | null>(null);
  const itens = useRef(new Map<string, HTMLLIElement>());
  const comecouNoFundo = useRef(false);

  const lista = [
    ...local.ordem.flatMap((tipo) => opcoes.find((o) => o.tipo === tipo) ?? []),
    ...opcoes.filter((o) => !local.ordem.includes(o.tipo)),
  ];

  // Devolve a ordem com o card na nova posição (ou a mesma, se não mudou)
  function mover(ordem: string[], tipo: string, para: number) {
    const semEle = ordem.filter((t) => t !== tipo);
    const destino = Math.max(0, Math.min(para, semEle.length));
    if (ordem[destino] === tipo) return ordem;
    return [...semEle.slice(0, destino), tipo, ...semEle.slice(destino)];
  }

  function salvarOrdem(ordem: string[]) {
    if (ordem.join() === chave) return;
    setErro(false);
    iniciar(async () => {
      const resultado = await reordenarDestaques(ordem);
      if (resultado.ok) {
        router.refresh();
      } else {
        setLocal({ chave, ordem: fixados });
        setErro(true);
      }
    });
  }

  // Eventos de ponteiro funcionam com mouse e com o dedo
  function comecarArraste(tipo: string) {
    let ordem = local.ordem;
    setArrastando(tipo);

    function aoMover(evento: PointerEvent) {
      // Nova posição = quantos outros cards têm o meio acima do ponteiro
      const para = ordem.filter((outro) => {
        const item = itens.current.get(outro);
        if (outro === tipo || !item) return false;
        const { top, height } = item.getBoundingClientRect();
        return evento.clientY > top + height / 2;
      }).length;
      const nova = mover(ordem, tipo, para);
      if (nova === ordem) return;
      ordem = nova;
      setLocal({ chave, ordem });
    }

    function aoSoltar() {
      window.removeEventListener("pointermove", aoMover);
      window.removeEventListener("pointerup", aoSoltar);
      window.removeEventListener("pointercancel", aoSoltar);
      setArrastando(null);
      salvarOrdem(ordem);
    }

    window.addEventListener("pointermove", aoMover);
    window.addEventListener("pointerup", aoSoltar);
    window.addEventListener("pointercancel", aoSoltar);
  }

  // Quem usa teclado muda a ordem com as setas
  function moverComSeta(tipo: string, passo: number) {
    const nova = mover(local.ordem, tipo, local.ordem.indexOf(tipo) + passo);
    if (nova === local.ordem) return;
    setLocal({ chave, ordem: nova });
    salvarOrdem(nova);
  }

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
        className="flex min-h-[72px] min-w-[72px] flex-1 items-center justify-center rounded-2xl border border-dashed border-borda text-primaria-clara"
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
        onPointerDown={(evento) => {
          comecouNoFundo.current = evento.target === evento.currentTarget;
        }}
        onClick={(evento) => {
          // Clique no fundo escuro fecha a janela (arraste que termina lá, não)
          if (
            comecouNoFundo.current &&
            evento.target === evento.currentTarget
          ) {
            dialogo.current?.close();
          }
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
          {local.ordem.length > 1 && (
            <p className="text-sm text-texto-suave">{t("ajudaOrdem")}</p>
          )}

          <ul className="flex flex-col gap-2">
            {lista.map((opcao) => (
              <li
                key={opcao.tipo}
                ref={(item) => {
                  if (item) itens.current.set(opcao.tipo, item);
                  else itens.current.delete(opcao.tipo);
                }}
                className={`flex min-h-14 items-center gap-2 rounded-xl bg-cartao-2 px-3 py-2 ${
                  arrastando === opcao.tipo ? "ring-2 ring-primaria" : ""
                }`}
              >
                {opcao.ativo && local.ordem.length > 1 && (
                  <button
                    type="button"
                    onPointerDown={(evento) => {
                      if (evento.button !== 0) return;
                      evento.preventDefault();
                      comecarArraste(opcao.tipo);
                    }}
                    onKeyDown={(evento) => {
                      if (evento.key === "ArrowUp") {
                        evento.preventDefault();
                        moverComSeta(opcao.tipo, -1);
                      } else if (evento.key === "ArrowDown") {
                        evento.preventDefault();
                        moverComSeta(opcao.tipo, 1);
                      }
                    }}
                    aria-label={t("arrastar", { nome: opcao.titulo })}
                    title={t("arrastar", { nome: opcao.titulo })}
                    // touch-none: no celular, o dedo arrasta o card em vez de rolar
                    className="-ml-2 flex min-h-11 min-w-9 shrink-0 cursor-grab touch-none items-center justify-center text-texto-suave select-none active:cursor-grabbing"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <circle cx="9" cy="6" r="1.8" />
                      <circle cx="15" cy="6" r="1.8" />
                      <circle cx="9" cy="12" r="1.8" />
                      <circle cx="15" cy="12" r="1.8" />
                      <circle cx="9" cy="18" r="1.8" />
                      <circle cx="15" cy="18" r="1.8" />
                    </svg>
                  </button>
                )}
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-sm font-semibold">{opcao.titulo}</span>
                  <span className="text-xs text-texto-suave">
                    {opcao.disponivel ? opcao.descricao : opcao.exigencia}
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
