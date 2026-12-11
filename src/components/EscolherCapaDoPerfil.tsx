"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { buscarMinhaCapa, definirCapaDoPerfil } from "@/lib/acoes-perfil";
import {
  FUNDO_DOS_GRADIENTES,
  GRADIENTES_DA_CAPA,
  type GradienteDaCapa,
} from "@/lib/capa-do-perfil";

type JogoDaBiblioteca = {
  id: number;
  title: string;
  coverImageId: string | null;
};

// Endereço da arte no IGDB (não importamos lib/jogos aqui: ela usa o banco,
// que só existe no servidor)
function urlDaArte(coverImageId: string, tamanho: string) {
  return `https://images.igdb.com/igdb/image/upload/${tamanho}/${coverImageId}.jpg`;
}

// Escolha da capa do perfil (em Configurações): um gradiente pronto ou a arte
// de um jogo da própria biblioteca. A mudança é salva na hora.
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
    aurora: t("aurora"),
    "por-do-sol": t("porDoSol"),
    oceano: t("oceano"),
    neon: t("neon"),
    floresta: t("floresta"),
    noite: t("noite"),
  };

  // Sem escolha salva, o perfil usa a aurora
  const capaAtiva = capa ?? "grad:aurora";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold">{t("titulo")}</h3>
        <p className="text-xs text-texto-suave">{t("ajuda")}</p>
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="text-xs font-semibold text-texto-suave">
          {t("gradientes")}
        </h4>
        <div
          role="group"
          aria-label={t("gradientes")}
          className="grid grid-cols-3 gap-3"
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
                className={`flex min-h-11 flex-col gap-2 rounded-xl border p-2 text-xs font-semibold disabled:opacity-60 ${
                  ativa
                    ? "border-primaria bg-primaria/15 text-texto"
                    : "border-borda bg-cartao text-texto-suave"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-10 w-full rounded-lg"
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
          className="min-h-11 rounded-xl border border-borda bg-cartao px-4 text-sm text-texto placeholder:text-texto-suave"
        />

        {resultados !== null && resultados.length === 0 && (
          <p className="text-xs text-texto-suave">{t("semResultados")}</p>
        )}

        {resultados !== null && resultados.length > 0 && (
          <ul className="grid grid-cols-4 gap-3">
            {resultados.map((jogo) => {
              const ativa = capaAtiva === `jogo:${jogo.id}`;
              return (
                <li key={jogo.id}>
                  <button
                    type="button"
                    onClick={() => escolher(`jogo:${jogo.id}`, jogo)}
                    disabled={pendente || !jogo.coverImageId}
                    aria-pressed={ativa}
                    title={jogo.title}
                    className={`block w-full overflow-hidden rounded-lg border-2 disabled:opacity-40 ${
                      ativa ? "border-primaria" : "border-transparent"
                    }`}
                  >
                    {jogo.coverImageId ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={urlDaArte(jogo.coverImageId, "t_cover_small")}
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

      {erro && (
        <p role="alert" className="text-xs font-semibold text-destaque">
          {t("erro")}
        </p>
      )}
    </div>
  );
}
