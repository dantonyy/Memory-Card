"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { iconesDoJogo, type IconeParaEscolher } from "@/lib/acoes-icones";
import { criarPostagem, opcoesDeEtiqueta } from "@/lib/acoes-postagens";
import {
  TAGS_DE_POSTAGEM,
  TAMANHO_DA_POSTAGEM,
  TAMANHO_DO_TITULO,
} from "@/lib/postagens";
import { validarCorpo } from "@/lib/corpo-da-postagem";
import { EditorDaPostagem, type ControleDoEditor } from "./EditorDaPostagem";
import { SeletorDeIcones } from "./SeletorDeIcones";
import { Botao } from "./ui/Botao";
import { Selecao } from "./ui/Selecao";
import { classeCampo, classeCartao, classeEtiqueta } from "./ui/estilos";

type Jogo = { id: number; title: string; coverImageId: string | null };

const capa = (id: string) =>
  `https://images.igdb.com/igdb/image/upload/t_cover_small/${id}.jpg`;

export function NovaPostagem({
  jogoFixo,
  generoFixo,
  plataformaFixa,
  aoPublicar,
}: {
  // Na página de um jogo, gênero ou plataforma a publicação já vai marcada
  jogoFixo?: number;
  generoFixo?: string;
  plataformaFixa?: string;
  // Chamada depois de publicar com sucesso (a janela de Publicar usa para fechar)
  aoPublicar?: () => void;
}) {
  const t = useTranslations("Comunidade");
  const tCatalogo = useTranslations("Catalogo");
  const [titulo, setTitulo] = useState("");
  // O que o editor mandou; o texto puro sai da versão já conferida
  const [corpo, setCorpo] = useState<unknown>(null);
  const conferido = corpo ? validarCorpo(corpo) : null;
  const texto = conferido?.ok ? conferido.texto : "";
  const campo = useRef<ControleDoEditor>(null);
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
  const [dadosDeIcones, setDadosDeIcones] = useState<{
    gameId: number;
    lista: IconeParaEscolher[];
  } | null>(null);

  // Ícones do jogo escolhido (vazio se o jogo não tem)
  useEffect(() => {
    if (jogoAtual === null) return undefined;
    let ativo = true;
    iconesDoJogo(jogoAtual)
      .then((lista) => {
        if (ativo) setDadosDeIcones({ gameId: jogoAtual, lista });
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [jogoAtual]);
  const icones =
    jogoAtual !== null && dadosDeIcones?.gameId === jogoAtual
      ? dadosDeIcones.lista
      : [];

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
    if (!texto.trim() || texto.length > TAMANHO_DA_POSTAGEM) return;
    iniciar(async () => {
      const resultado = await criarPostagem({
        titulo: titulo || null,
        corpo,
        texto,
        gameId: jogoAtual,
        tag: tag || null,
        genero: generoFixo ?? (generoEscolhido || null),
        plataforma: plataformaFixa ?? (plataformaEscolhida || null),
      }).catch(() => ({ ok: false as const, erro: "invalido" as const }));
      if (resultado.ok) {
        setTitulo("");
        campo.current?.limpar();
        setCorpo(null);
        setJogo(null);
        setTag("");
        setGenero("");
        setPlataforma("");
        setProcurando(false);
        toast.success(t("publicado"));
        aoPublicar?.();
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

  const publicarBloqueado =
    enviando || !texto.trim() || texto.length > TAMANHO_DA_POSTAGEM;

  return (
    <form
      onSubmit={publicar}
      className={`flex flex-col gap-4 ${classeCartao}`}
    >
      <input
        type="text"
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        maxLength={TAMANHO_DO_TITULO}
        aria-label={t("tituloRotulo")}
        placeholder={t("tituloRotulo")}
        className={`w-full font-semibold ${classeCampo}`}
      />

      <EditorDaPostagem
        controle={campo}
        icones={icones}
        aoMudar={setCorpo}
        rotulo={t("textoRotulo")}
        placeholder={t("textoExemplo")}
      />

      <SeletorDeIcones
        icones={icones}
        inserir={(icone) => campo.current?.inserirIcone(icone)}
        lateral={
          <p
            className={`text-xs tabular-nums ${texto.length > TAMANHO_DA_POSTAGEM ? "text-perigo" : "text-texto-suave"}`}
          >
            {texto.length}/{TAMANHO_DA_POSTAGEM}
          </p>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {jogoFixo ? null : jogo ? (
          <button
            type="button"
            onClick={() => setJogo(null)}
            aria-label={t("tirarJogo", { jogo: jogo.title })}
            className="flex min-h-11 items-center gap-2 rounded-full bg-texto py-1 pr-3 pl-1 text-[13px] font-semibold text-fundo md:min-h-[34px]"
          >
            {jogo.coverImageId && (
              <Image
                src={capa(jogo.coverImageId)}
                alt=""
                width={27}
                height={36}
                className="h-8 w-6 rounded-md object-cover"
              />
            )}
            <span className="max-w-40 truncate">{jogo.title}</span>
            <span aria-hidden="true">×</span>
          </button>
        ) : (
          <Botao
            aria-expanded={procurando}
            onClick={() => setProcurando(!procurando)}
          >
            {t("maisJogo")}
          </Botao>
        )}

        <Selecao
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          aria-label={t("tagRotulo")}
        >
          <option value="">{t("semTag")}</option>
          {TAGS_DE_POSTAGEM.map((valor) => (
            <option key={valor} value={valor}>
              {t(`tag.${valor}`)}
            </option>
          ))}
        </Selecao>

        {generoFixo ? (
          <span className={classeEtiqueta}>{tCatalogo(`generos.${generoFixo}`)}</span>
        ) : (
          !jogoAtual && (
            <Selecao
              value={genero}
              onChange={(e) => setGenero(e.target.value)}
              aria-label={t("generoRotulo")}
              className="max-w-full"
            >
              <option value="">{t("semGenero")}</option>
              {opcoes.generos.map((chave) => (
                <option key={chave} value={chave}>
                  {tCatalogo(`generos.${chave}`)}
                </option>
              ))}
            </Selecao>
          )
        )}

        {plataformaFixa ? (
          <span className={classeEtiqueta}>
            {tCatalogo(`plataformas.${plataformaFixa}`)}
          </span>
        ) : (
          opcoes.plataformas.length > 0 && (
            <Selecao
              value={plataformaEscolhida}
              onChange={(e) => setPlataforma(e.target.value)}
              aria-label={t("plataformaRotulo")}
              className="max-w-full"
            >
              <option value="">{t("semPlataforma")}</option>
              {opcoes.plataformas.map((chave) => (
                <option key={chave} value={chave}>
                  {tCatalogo(`plataformas.${chave}`)}
                </option>
              ))}
            </Selecao>
          )
        )}
      </div>

      {procurando && !jogo && !jogoFixo && (
        <BuscaDeJogo
          escolher={(escolhido) => {
            setJogo(escolhido);
            setProcurando(false);
          }}
        />
      )}

      <div className="flex justify-end border-t border-luz pt-4">
        <Botao
          type="submit"
          variante="primario"
          disabled={publicarBloqueado}
          className="w-full md:w-auto"
        >
          {t("publicar")}
        </Botao>
      </div>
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
        className={`w-full ${classeCampo}`}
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
                className="flex w-full items-center gap-3 rounded-controle p-1.5 text-left text-sm font-semibold hover:bg-white/10"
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
