"use client";

import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { criarPostagem, opcoesDeEtiqueta } from "@/lib/acoes-postagens";
import { TAGS_DE_POSTAGEM, TAMANHO_DA_POSTAGEM } from "@/lib/postagens";
import { CampoComMencoes } from "./CampoComMencoes";

type Jogo = { id: number; title: string; coverImageId: string | null };

const capa = (id: string) =>
  `https://images.igdb.com/igdb/image/upload/t_cover_small/${id}.jpg`;

const classeCampo =
  "rounded-xl border border-borda bg-fundo px-3 text-sm text-texto outline-none placeholder:text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria";

export function NovaPostagem({
  jogoFixo,
  generoFixo,
  plataformaFixa,
}: {
  // Na página de um jogo, gênero ou plataforma a publicação já vai marcada
  jogoFixo?: number;
  generoFixo?: string;
  plataformaFixa?: string;
}) {
  const t = useTranslations("Comunidade");
  const tCatalogo = useTranslations("Catalogo");
  const [texto, setTexto] = useState("");
  const [jogo, setJogo] = useState<Jogo | null>(null);
  const [procurando, setProcurando] = useState(false);
  const [tag, setTag] = useState("");
  const [enviando, iniciar] = useTransition();
  const [genero, setGenero] = useState("");
  const [plataforma, setPlataforma] = useState("");
  const [opcoes, setOpcoes] = useState<{
    generos: string[];
    plataformas: string[];
  }>({ generos: [], plataformas: [] });
  const jogoAtual = jogoFixo ?? jogo?.id ?? null;

  useEffect(() => {
    let ativo = true;
    opcoesDeEtiqueta(jogoAtual).then((novas) => {
      if (ativo) setOpcoes(novas);
    });
    return () => {
      ativo = false;
    };
  }, [jogoAtual]);

  // Trocou de jogo e a plataforma escolhida não existe nele: deixa de valer
  const plataformaEscolhida = opcoes.plataformas.includes(plataforma)
    ? plataforma
    : "";
  // Com jogo, o gênero vem dele
  const generoEscolhido = jogoAtual ? "" : genero;

  function publicar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!texto.trim()) return;
    iniciar(async () => {
      const resultado = await criarPostagem({
        texto,
        gameId: jogoAtual,
        tag: tag || null,
        genero: generoFixo ?? (generoEscolhido || null),
        plataforma: plataformaFixa ?? (plataformaEscolhida || null),
      }).catch(() => ({ ok: false as const, erro: "invalido" as const }));
      if (resultado.ok) {
        setTexto("");
        setJogo(null);
        setTag("");
        setGenero("");
        setPlataforma("");
        setProcurando(false);
        toast.success(t("publicado"));
      } else {
        toast.error(
          t(
            resultado.erro === "devagar"
              ? "devagar"
              : resultado.erro === "plataforma"
                ? "semEssaPlataforma"
                : "erro",
          ),
        );
      }
    });
  }

  return (
    <form
      onSubmit={publicar}
      className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 shadow-suave"
    >
      <CampoComMencoes
        valor={texto}
        mudar={setTexto}
        maxLength={TAMANHO_DA_POSTAGEM}
        rows={3}
        aria-label={t("textoRotulo")}
        placeholder={t("textoExemplo")}
        className={`w-full resize-y py-2 ${classeCampo}`}
      />

      <div className="flex flex-wrap items-center gap-2">
        {jogoFixo ? null : jogo ? (
          <button
            type="button"
            onClick={() => setJogo(null)}
            aria-label={t("tirarJogo", { jogo: jogo.title })}
            className="flex min-h-11 items-center gap-2 rounded-xl bg-cartao-2 py-1 pr-3 pl-1 text-sm font-semibold"
          >
            {jogo.coverImageId && (
              <Image
                src={capa(jogo.coverImageId)}
                alt=""
                width={27}
                height={36}
                className="h-9 w-[27px] rounded-md object-cover"
              />
            )}
            <span className="max-w-40 truncate">{jogo.title}</span>
            <span aria-hidden="true">×</span>
          </button>
        ) : (
          <button
            type="button"
            aria-expanded={procurando}
            onClick={() => setProcurando(!procurando)}
            className="min-h-11 rounded-full border border-borda px-4 text-sm font-semibold"
          >
            {t("maisJogo")}
          </button>
        )}

        <select
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          aria-label={t("tagRotulo")}
          className={`h-11 ${classeCampo}`}
        >
          <option value="">{t("semTag")}</option>
          {TAGS_DE_POSTAGEM.map((valor) => (
            <option key={valor} value={valor}>
              {t(`tag.${valor}`)}
            </option>
          ))}
        </select>

        {generoFixo ? (
          <span className="rounded-full bg-cartao-2 px-4 py-2 text-sm font-semibold">
            {tCatalogo(`generos.${generoFixo}`)}
          </span>
        ) : (
          !jogoAtual && (
            <select
              value={genero}
              onChange={(e) => setGenero(e.target.value)}
              aria-label={t("generoRotulo")}
              className={`h-11 max-w-full ${classeCampo}`}
            >
              <option value="">{t("semGenero")}</option>
              {opcoes.generos.map((chave) => (
                <option key={chave} value={chave}>
                  {tCatalogo(`generos.${chave}`)}
                </option>
              ))}
            </select>
          )
        )}

        {plataformaFixa ? (
          <span className="rounded-full bg-cartao-2 px-4 py-2 text-sm font-semibold">
            {tCatalogo(`plataformas.${plataformaFixa}`)}
          </span>
        ) : (
          opcoes.plataformas.length > 0 && (
            <select
              value={plataformaEscolhida}
              onChange={(e) => setPlataforma(e.target.value)}
              aria-label={t("plataformaRotulo")}
              className={`h-11 max-w-full ${classeCampo}`}
            >
              <option value="">{t("semPlataforma")}</option>
              {opcoes.plataformas.map((chave) => (
                <option key={chave} value={chave}>
                  {tCatalogo(`plataformas.${chave}`)}
                </option>
              ))}
            </select>
          )
        )}

        <button
          type="submit"
          disabled={enviando || !texto.trim()}
          className="ml-auto min-h-11 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria disabled:opacity-60"
        >
          {t("publicar")}
        </button>
      </div>

      {procurando && !jogo && !jogoFixo && (
        <BuscaDeJogo
          escolher={(escolhido) => {
            setJogo(escolhido);
            setProcurando(false);
          }}
        />
      )}
    </form>
  );
}

function BuscaDeJogo({ escolher }: { escolher: (jogo: Jogo) => void }) {
  const t = useTranslations("Comunidade");
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState<{
    consulta: string;
    jogos: Jogo[];
  } | null>(null);
  const consulta = texto.trim();

  // Espera 250 ms depois da última tecla e cancela a busca anterior
  useEffect(() => {
    if (consulta.length < 2) return undefined;

    const controle = new AbortController();
    const espera = setTimeout(async () => {
      try {
        const resposta = await fetch(
          `/api/busca?q=${encodeURIComponent(consulta)}`,
          { signal: controle.signal },
        );
        if (!resposta.ok) throw new Error("A busca falhou");
        const dados = (await resposta.json()) as { jogos: Jogo[] };
        setResultado({ consulta, jogos: dados.jogos });
      } catch {
        if (!controle.signal.aborted) setResultado({ consulta, jogos: [] });
      }
    }, 250);

    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [consulta]);

  const atual = resultado?.consulta === consulta ? resultado : null;

  return (
    <div className="flex flex-col gap-2">
      <input
        type="search"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        // Enter na busca não publica o texto sem querer
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
        autoFocus
        autoComplete="off"
        aria-label={t("buscarJogo")}
        placeholder={t("buscarJogo")}
        className={`h-11 ${classeCampo}`}
      />
      {atual && atual.jogos.length === 0 && (
        <p className="text-sm text-texto-suave">{t("nenhumJogo")}</p>
      )}
      {atual && atual.jogos.length > 0 && (
        <ul className="flex flex-col gap-1">
          {atual.jogos.map((jogo) => (
            <li key={jogo.id}>
              <button
                type="button"
                onClick={() => escolher(jogo)}
                className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left text-sm font-semibold hover:bg-cartao-2"
              >
                {jogo.coverImageId && (
                  <Image
                    src={capa(jogo.coverImageId)}
                    alt=""
                    width={36}
                    height={48}
                    className="h-12 w-9 shrink-0 rounded-lg object-cover"
                  />
                )}
                <span className="min-w-0 truncate">{jogo.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
