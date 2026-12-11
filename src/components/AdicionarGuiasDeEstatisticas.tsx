"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  adicionarJogoDeEstatisticasABiblioteca,
  definirGuiaDeEstatisticas,
} from "@/lib/acoes-estatisticas";
import { lerJogoGacha } from "@/lib/gacha";
import { FormularioContaGacha } from "./FormularioContaGacha";

export type JogoDoModal = {
  jogo: string;
  // Endereço do jogo no catálogo: liga o resultado da busca ao jogo com estatísticas
  slug: string;
  nome: string;
  // Já é uma guia da aba?
  ativo: boolean;
  // O painel de estatísticas deste jogo já existe?
  comPainel: boolean;
  // O jogo está na biblioteca da pessoa?
  naBiblioteca: boolean;
  // A conta do jogo já está conectada?
  conectado: boolean;
};

// Resultado da busca de jogos (mesma rota da busca do topo)
type ResultadoDaBusca = {
  id: number;
  title: string;
  slug: string;
  ano: number | null;
};
type EstadoDaBusca = {
  termo: string;
  jogos: ResultadoDaBusca[];
  erro: boolean;
};

// Botão "+" das guias de Estatísticas e a janela para escolher os jogos.
// Cada jogo mostra o próximo passo: adicionar à biblioteca, conectar a conta
// (UID) ou colocar na aba. Tudo sem sair da janela. A busca procura em todo o
// catálogo, mas só os jogos que têm estatísticas (a lista "jogos") podem ser
// adicionados; os outros aparecem como "ainda sem estatísticas".
export function AdicionarGuiasDeEstatisticas({
  jogos,
}: {
  jogos: JogoDoModal[];
}) {
  const t = useTranslations("GuiasEstatisticas");
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [contaAberta, setContaAberta] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const [termo, setTermo] = useState("");
  const [busca, setBusca] = useState<EstadoDaBusca | null>(null);

  const termoLimpo = termo.trim();
  const buscando = termoLimpo.length >= 2;
  // Ainda esperando a resposta deste termo (ou o tempo de espera antes de buscar)
  const carregandoBusca =
    buscando && (busca === null || busca.termo !== termoLimpo);

  // Busca depois de 300 ms sem digitar, cancelando a busca anterior
  useEffect(() => {
    if (termoLimpo.length < 2) return;
    const controle = new AbortController();
    const espera = setTimeout(async () => {
      try {
        const resposta = await fetch(
          `/api/busca?q=${encodeURIComponent(termoLimpo)}`,
          { signal: controle.signal },
        );
        if (!resposta.ok) throw new Error("busca");
        const dados = (await resposta.json()) as { jogos: ResultadoDaBusca[] };
        setBusca({ termo: termoLimpo, jogos: dados.jogos, erro: false });
      } catch {
        if (controle.signal.aborted) return;
        setBusca({ termo: termoLimpo, jogos: [], erro: true });
      }
    }, 300);
    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [termoLimpo]);

  function alternar(item: JogoDoModal) {
    const aviso = toast.loading(t("salvandoAviso"));
    iniciar(async () => {
      try {
        const resultado = await definirGuiaDeEstatisticas(
          item.jogo,
          !item.ativo,
        );
        if (resultado.ok) {
          toast.success(
            item.ativo
              ? t("avisoGuiaRemovida", { jogo: item.nome })
              : t("avisoGuiaAdicionada", { jogo: item.nome }),
            { id: aviso },
          );
          router.refresh();
        } else {
          toast.error(t("erro"), { id: aviso, duration: 8000 });
        }
      } catch {
        toast.error(t("erro"), { id: aviso, duration: 8000 });
      }
    });
  }

  function adicionarABiblioteca(item: JogoDoModal) {
    const aviso = toast.loading(t("adicionandoBiblioteca"));
    iniciar(async () => {
      try {
        const resultado = await adicionarJogoDeEstatisticasABiblioteca(
          item.jogo,
        );
        if (resultado.ok) {
          toast.success(t("avisoNaBiblioteca", { jogo: item.nome }), {
            id: aviso,
          });
          // O jogo agora está na biblioteca: abre o passo de conectar a conta
          setContaAberta(item.jogo);
          router.refresh();
        } else {
          toast.error(t("erroBiblioteca"), { id: aviso, duration: 8000 });
        }
      } catch {
        toast.error(t("erroBiblioteca"), { id: aviso, duration: 8000 });
      }
    });
  }

  function linhaDoJogo(item: JogoDoModal) {
    const jogoGacha = lerJogoGacha(item.jogo);
    const mostrarConta =
      contaAberta === item.jogo &&
      item.naBiblioteca &&
      !item.conectado &&
      jogoGacha !== undefined;

    // Próximo passo deste jogo
    let situacao: string | null = null;
    if (!item.naBiblioteca) situacao = t("situacaoSemBiblioteca");
    else if (!item.conectado) situacao = t("situacaoSemConta");
    else if (!item.comPainel) situacao = t("emBreve");
    else if (item.ativo) situacao = t("naAba");

    return (
      <li
        key={item.jogo}
        className="flex flex-col gap-3 rounded-xl bg-cartao-2 px-3 py-2"
      >
        <div className="flex min-h-14 items-center justify-between gap-3">
          <span className="flex min-w-0 flex-col">
            <span className="text-sm font-semibold">{item.nome}</span>
            {situacao && (
              <span className="text-xs text-texto-suave">
                {situacao}
              </span>
            )}
          </span>

          {!item.naBiblioteca ? (
            <button
              type="button"
              onClick={() => adicionarABiblioteca(item)}
              disabled={pendente}
              className="min-h-11 shrink-0 rounded-full bg-primaria px-4 text-sm font-semibold text-sobre-primaria disabled:opacity-60"
            >
              {pendente
                ? t("adicionandoBiblioteca")
                : t("adicionarBiblioteca")}
            </button>
          ) : !item.conectado ? (
            <button
              type="button"
              onClick={() =>
                setContaAberta(
                  contaAberta === item.jogo ? null : item.jogo,
                )
              }
              aria-expanded={mostrarConta}
              className="min-h-11 shrink-0 rounded-full bg-primaria px-4 text-sm font-semibold text-sobre-primaria"
            >
              {mostrarConta ? t("fechar") : t("conectarConta")}
            </button>
          ) : (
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
              {pendente
                ? t("salvando")
                : item.ativo
                  ? t("removerJogo")
                  : t("adicionarJogo")}
            </button>
          )}
        </div>

        {mostrarConta && jogoGacha && (
          <FormularioContaGacha jogos={[jogoGacha]} abertoDeInicio />
        )}
      </li>
    );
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
        onClose={() => {
          setTermo("");
          setBusca(null);
        }}
        onClick={(evento) => {
          // Clique no fundo escuro fecha a janela
          if (evento.target === evento.currentTarget) dialogo.current?.close();
        }}
        className="m-auto max-h-[90vh] w-[min(92vw,30rem)] overflow-y-auto rounded-cartao bg-cartao p-5 text-texto shadow-suave backdrop:bg-black/60"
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

          <label className="flex flex-col gap-1">
            <span className="sr-only">{t("buscaRotulo")}</span>
            <input
              type="search"
              value={termo}
              onChange={(evento) => setTermo(evento.target.value)}
              placeholder={t("buscaPlaceholder")}
              autoComplete="off"
              className="h-11 w-full rounded-full bg-cartao-2 px-4 text-[15px] text-texto outline-none placeholder:text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria"
            />
          </label>

          {!buscando ? (
            <ul className="flex flex-col gap-2">
              {jogos.map((item) => linhaDoJogo(item))}
            </ul>
          ) : carregandoBusca ? (
            <p role="status" className="text-sm text-texto-suave">
              {t("buscando")}
            </p>
          ) : busca?.erro ? (
            <p role="alert" className="text-sm font-semibold text-destaque">
              {t("buscaErro")}
            </p>
          ) : busca && busca.jogos.length === 0 ? (
            <p className="text-sm text-texto-suave">{t("buscaVazio")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {busca?.jogos.map((resultado) => {
                const comEstatisticas = jogos.find(
                  (item) => item.slug === resultado.slug,
                );
                if (comEstatisticas) return linhaDoJogo(comEstatisticas);
                return (
                  <li
                    key={resultado.id}
                    className="flex min-h-14 flex-col justify-center gap-0.5 rounded-xl bg-cartao-2 px-3 py-2"
                  >
                    <span className="text-sm font-semibold">
                      {resultado.title}
                      {resultado.ano ? ` (${resultado.ano})` : ""}
                    </span>
                    <span className="text-xs text-texto-suave">
                      {t("semEstatisticas")}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <p className="text-xs text-texto-suave">{t("buscaAjuda")}</p>
        </div>
      </dialog>
    </>
  );
}
