"use client";

import { useTranslations } from "next-intl";
import { Botao } from "./ui/Botao";
import { classeCampo } from "./ui/estilos";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  buscarArtesDoJogo,
  buscarMinhaCapa,
  definirCapaDoPerfil,
} from "@/lib/acoes-perfil";
import {
  FUNDO_DOS_GRADIENTES,
  GRADIENTES_DA_CAPA,
  urlDaImagemIgdb,
  type GradienteDaCapa,
} from "@/lib/capa-do-perfil";

type JogoDaBiblioteca = {
  id: number;
  title: string;
  coverImageId: string | null;
};

type ArteDoJogo = { id: string; tipo: "arte" | "print" };

// Escolha da capa do perfil (em Configurações): um gradiente pronto ou uma arte
// oficial de um jogo da própria biblioteca. A mudança é salva na hora.
export function EscolherCapaDoPerfil() {
  const t = useTranslations("CapaDoPerfil");
  // Texto guardado no banco ("grad:aurora", "jogo:12") ou null = padrão
  const [capa, setCapa] = useState<string | null>(null);
  const [jogoAtual, setJogoAtual] = useState<JogoDaBiblioteca | null>(null);
  const [carregou, setCarregou] = useState(false);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  const [texto, setTexto] = useState("");
  // null = ainda não buscou nada (a lista abre ao focar no campo)
  const [resultados, setResultados] = useState<JogoDaBiblioteca[] | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const numeroDaBusca = useRef(0);

  // Jogo aberto para escolher uma das artes dele
  const [jogoAberto, setJogoAberto] = useState<JogoDaBiblioteca | null>(null);
  const [artes, setArtes] = useState<ArteDoJogo[] | null>(null);
  const jogoDasArtes = useRef(0);

  useEffect(() => {
    let ativo = true;
    buscarMinhaCapa().then((atual) => {
      if (!ativo) return;
      setCapa(atual.capa);
      setJogoAtual(atual.jogo);
      setCarregou(true);
    });
    return () => {
      ativo = false;
      if (espera.current) clearTimeout(espera.current);
    };
  }, []);

  async function buscar(consulta: string) {
    const numero = ++numeroDaBusca.current;
    const resposta = await fetch(
      `/api/minha-biblioteca?q=${encodeURIComponent(consulta)}`,
    );
    // Ignora respostas antigas (a pessoa já digitou outra coisa)
    if (numero !== numeroDaBusca.current) return;
    if (!resposta.ok) {
      setResultados([]);
      return;
    }
    const dados = (await resposta.json()) as { jogos: JogoDaBiblioteca[] };
    setResultados(dados.jogos);
  }

  function aoDigitar(valor: string) {
    setTexto(valor);
    if (espera.current) clearTimeout(espera.current);
    // Espera a pessoa parar de digitar para não buscar a cada letra
    espera.current = setTimeout(() => buscar(valor.trim()), 300);
  }

  async function abrirJogo(jogo: JogoDaBiblioteca) {
    setJogoAberto(jogo);
    setArtes(null);
    jogoDasArtes.current = jogo.id;
    const lista = await buscarArtesDoJogo(jogo.id);
    // Ignora se a pessoa já abriu outro jogo enquanto carregava
    if (jogoDasArtes.current !== jogo.id) return;
    setArtes(lista);
  }

  function escolher(novaCapa: string, jogo: JogoDaBiblioteca | null) {
    const anterior = { capa, jogoAtual };
    setErro(false);
    setCapa(novaCapa);
    setJogoAtual(jogo);
    iniciar(async () => {
      const resultado = await definirCapaDoPerfil(novaCapa);
      if (!resultado.ok) {
        setCapa(anterior.capa);
        setJogoAtual(anterior.jogoAtual);
        setErro(true);
      }
    });
  }

  const nomes: Record<GradienteDaCapa, string> = {
    fogueira: t("fogueira"),
    "por-do-sol": t("porDoSol"),
    violeta: t("violeta"),
    arcade: t("arcade"),
    floresta: t("floresta"),
    noite: t("noite"),
  };

  // Sem escolha salva, o perfil usa a fogueira
  const capaAtiva = capa ?? "grad:fogueira";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase">{t("titulo")}</h2>
        <p className="text-sm text-texto-suave">{t("ajuda")}</p>
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="text-xs font-semibold text-texto-suave">
          {t("gradientes")}
        </h4>
        <div
          role="group"
          aria-label={t("gradientes")}
          className="grid grid-cols-3 gap-3 md:grid-cols-6"
        >
          {GRADIENTES_DA_CAPA.map((chave) => {
            const ativa = carregou && capaAtiva === `grad:${chave}`;
            return (
              <button
                key={chave}
                type="button"
                onClick={() => escolher(`grad:${chave}`, null)}
                disabled={pendente || !carregou}
                aria-pressed={ativa}
                className={`flex min-h-11 flex-col gap-2 rounded-2xl border p-2 text-xs font-semibold disabled:opacity-60 ${
                  ativa
                    ? "border-primaria-clara/70 bg-primaria/15 text-texto"
                    : "border-white/10 bg-white/[.04] text-texto-suave hover:bg-white/[.07]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-10 w-full rounded-[10px]"
                  style={{ background: FUNDO_DOS_GRADIENTES[chave] }}
                />
                {nomes[chave]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="text-xs font-semibold text-texto-suave">{t("arte")}</h4>

        {jogoAtual && capaAtiva.startsWith("jogo:") && (
          <p className="text-xs text-texto">
            {t("arteAtual", { titulo: jogoAtual.title })}
          </p>
        )}

        {capaAtiva.startsWith("arte:") && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={urlDaImagemIgdb(capaAtiva.slice(5), "t_screenshot_med")}
              alt=""
              className="aspect-video w-24 rounded-lg object-cover"
            />
            <p className="text-xs text-texto">{t("arteAtualPrevia")}</p>
          </div>
        )}

        <input
          type="search"
          value={texto}
          onChange={(evento) => aoDigitar(evento.target.value)}
          onFocus={() => {
            if (resultados === null) buscar(texto.trim());
          }}
          placeholder={t("buscar")}
          aria-label={t("buscar")}
          maxLength={80}
          className={classeCampo}
        />

        {resultados !== null && resultados.length === 0 && (
          <p className="text-xs text-texto-suave">{t("semResultados")}</p>
        )}

        {resultados !== null && resultados.length > 0 && (
          <ul className="grid grid-cols-4 gap-3 md:grid-cols-6">
            {resultados.map((jogo) => {
              const ativa = jogoAberto?.id === jogo.id;
              return (
                <li key={jogo.id}>
                  <button
                    type="button"
                    onClick={() => abrirJogo(jogo)}
                    disabled={pendente}
                    aria-pressed={ativa}
                    title={jogo.title}
                    className={`block w-full overflow-hidden rounded-lg border-2 disabled:opacity-40 ${
                      ativa ? "border-primaria-clara" : "border-transparent"
                    }`}
                  >
                    {jogo.coverImageId ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={urlDaImagemIgdb(jogo.coverImageId, "t_cover_small")}
                        alt={jogo.title}
                        className="aspect-[3/4] w-full object-cover"
                      />
                    ) : (
                      <span className="flex aspect-[3/4] items-center justify-center p-1 text-[10px] text-texto-suave">
                        {jogo.title}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {jogoAberto && (
        <div className="flex flex-col gap-3 rounded-2xl border border-white/[.07] bg-white/[.04] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">
              {t("artesDe", { titulo: jogoAberto.title })}
            </h4>
            <Botao
              variante="fantasma"
              tamanho="compacto"
              onClick={() => {
                jogoDasArtes.current = 0;
                setJogoAberto(null);
                setArtes(null);
              }}
            >
              {t("fechar")}
            </Botao>
          </div>

          {artes === null && (
            <p className="text-xs text-texto-suave">{t("carregandoArtes")}</p>
          )}

          {artes !== null && artes.length === 0 && (
            <p className="text-xs text-texto-suave">{t("semArtes")}</p>
          )}

          {artes !== null && artes.length > 0 && (
            <>
              <p className="text-xs text-texto-suave">{t("artesAjuda")}</p>
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {artes.map((arte) => {
                  const ativa = capaAtiva === `arte:${arte.id}`;
                  return (
                    <li key={arte.id}>
                      <button
                        type="button"
                        onClick={() => escolher(`arte:${arte.id}`, null)}
                        disabled={pendente}
                        aria-pressed={ativa}
                        title={arte.tipo === "arte" ? t("tipoArte") : t("tipoPrint")}
                        className={`block w-full overflow-hidden rounded-lg border-2 disabled:opacity-60 ${
                          ativa ? "border-primaria-clara" : "border-transparent"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={urlDaImagemIgdb(arte.id, "t_screenshot_med")}
                          alt={`${jogoAberto.title} (${arte.tipo === "arte" ? t("tipoArte") : t("tipoPrint")})`}
                          loading="lazy"
                          className="aspect-video w-full object-cover"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {artes !== null && jogoAberto.coverImageId && (
            <button
              type="button"
              onClick={() => escolher(`jogo:${jogoAberto.id}`, jogoAberto)}
              disabled={pendente}
              aria-pressed={capaAtiva === `jogo:${jogoAberto.id}`}
              className={`min-h-11 self-start rounded-full px-[15px] text-[13px] font-semibold disabled:opacity-60 md:min-h-[34px] ${
                capaAtiva === `jogo:${jogoAberto.id}`
                  ? "bg-texto text-fundo"
                  : "vidro border border-luz text-texto"
              }`}
            >
              {t("usarCapa")}
            </button>
          )}
        </div>
      )}

      {erro && (
        <p role="alert" className="text-xs font-semibold text-perigo">
          {t("erro")}
        </p>
      )}
    </div>
  );
}
