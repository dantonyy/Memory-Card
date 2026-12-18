"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { definirFavorito } from "@/lib/acoes-favoritos";

type JogoEncontrado = {
  id: number;
  title: string;
  coverImageId: string | null;
};

function urlDaCapa(coverImageId: string) {
  return `https://images.igdb.com/igdb/image/upload/t_cover_small/${coverImageId}.jpg`;
}

export function SeletorDeFavorito({
  slot,
  atual,
  rotulo,
}: {
  slot: number;
  atual: number | null;
  rotulo: string;
}) {
  const t = useTranslations("PerfilPublico");
  const dialogo = useRef<HTMLDialogElement>(null);
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  // Guarda de qual texto é o resultado, para não mostrar o de uma busca antiga
  const [resultado, setResultado] = useState<{
    consulta: string;
    jogos: JogoEncontrado[];
  } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  const consulta = texto.trim();

  // Com a janela aberta, consulta o servidor 250 ms depois da última tecla
  // (na abertura, sem texto, busca na hora), cancelando a consulta anterior
  useEffect(() => {
    if (!aberto) return undefined;

    const controle = new AbortController();
    const espera = setTimeout(
      async () => {
        try {
          const resposta = await fetch(
            `/api/minha-biblioteca?q=${encodeURIComponent(consulta)}`,
            { signal: controle.signal },
          );
          if (!resposta.ok) throw new Error("A busca falhou");
          const dados = (await resposta.json()) as { jogos: JogoEncontrado[] };
          setResultado({ consulta, jogos: dados.jogos });
        } catch {
          if (controle.signal.aborted) return;
          setResultado({ consulta, jogos: [] });
        }
      },
      consulta ? 250 : 0,
    );

    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [aberto, consulta]);

  const jogos = resultado?.consulta === consulta ? resultado.jogos : [];
  const buscando = resultado?.consulta !== consulta;

  function abrir() {
    setTexto("");
    setErro(null);
    setResultado(null);
    setAberto(true);
    dialogo.current?.showModal();
  }

  function fechar() {
    dialogo.current?.close();
  }

  // gameId null remove o jogo do espaço
  function escolher(gameId: number | null) {
    setErro(null);
    iniciar(async () => {
      const resultadoDaAcao = await definirFavorito(slot, gameId);
      if (resultadoDaAcao.ok) {
        fechar();
      } else {
        setErro(
          resultadoDaAcao.erro === "repetido"
            ? t("favoritoRepetido")
            : t("favoritoErro"),
        );
      }
    });
  }

  const textoDoBotao =
    atual === null ? t("favoritoEscolher") : t("favoritoTrocar");

  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={abrir}
          disabled={pendente}
          aria-label={`${rotulo}: ${textoDoBotao}`}
          className="vidro h-11 flex-1 rounded-[14px] border border-luz px-3 text-sm font-bold text-texto disabled:opacity-60"
        >
          {textoDoBotao}
        </button>

        {atual !== null && (
          <button
            type="button"
            onClick={() => escolher(null)}
            disabled={pendente}
            aria-label={`${rotulo}: ${t("favoritoRemover")}`}
            title={t("favoritoRemover")}
            className="vidro h-11 w-11 shrink-0 rounded-[14px] border border-luz text-lg font-bold text-texto disabled:opacity-60"
          >
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>

      {/* Erro de quem removeu com a janela fechada */}
      {erro && !aberto && (
        <p role="alert" className="text-xs font-semibold text-destaque">
          {erro}
        </p>
      )}

      <dialog
        ref={dialogo}
        aria-label={rotulo}
        onClose={() => setAberto(false)}
        onClick={(evento) => {
          // Clique no fundo escurecido fecha a janela
          if (evento.target === evento.currentTarget) fechar();
        }}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-3xl border border-luz bg-cartao p-4 text-texto shadow-suave backdrop:bg-black/60"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{rotulo}</h2>
          <button
            type="button"
            onClick={fechar}
            aria-label={t("favoritoFechar")}
            className="h-9 w-9 shrink-0 rounded-full bg-cartao-2 text-lg font-bold"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <input
          type="search"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          placeholder={t("favoritoBuscar")}
          aria-label={t("favoritoBuscar")}
          autoComplete="off"
          autoFocus
          className="mt-3 h-11 w-full rounded-full bg-cartao-2 px-4 text-[15px] font-medium text-texto outline-none placeholder:text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria"
        />

        {erro && aberto && (
          <p role="alert" className="mt-2 text-sm font-semibold text-destaque">
            {erro}
          </p>
        )}

        <div className="mt-3 max-h-[50vh] overflow-y-auto">
          {jogos.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {jogos.map((jogo) => (
                <li key={jogo.id}>
                  <button
                    type="button"
                    onClick={() => escolher(jogo.id)}
                    disabled={pendente}
                    className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left text-sm hover:bg-cartao-2 focus-visible:bg-cartao-2 disabled:opacity-60"
                  >
                    {jogo.coverImageId ? (
                      <Image
                        src={urlDaCapa(jogo.coverImageId)}
                        alt=""
                        width={36}
                        height={48}
                        className="h-12 w-9 shrink-0 rounded-md object-cover"
                      />
                    ) : (
                      <span className="h-12 w-9 shrink-0 rounded-md bg-cartao-2" />
                    )}
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {jogo.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2 py-2 text-sm text-texto-suave">
              {buscando ? t("favoritoBuscando") : t("favoritoNenhum")}
            </p>
          )}
        </div>
      </dialog>
    </div>
  );
}
