"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

export type ItemDaLinha = {
  id: string;
  jogo: string;
  tipo: "personagem" | "arma" | "cronica";
  titulo: string;
  subtitulo: string;
  iconPath: string | null;
  inicio: number;
  fim: number;
};

// Nomes próprios: não se traduzem. Cada jogo tem uma cor de destaque (classes inteiras
// para o Tailwind enxergar). Só os jogos com dados ficam clicáveis.
const JOGOS: { id: string; nome: string; curto: string; cor: string; ponto: string }[] = [
  { id: "HSR", nome: "Honkai: Star Rail", curto: "Honkai", cor: "border-violet-400/70 bg-violet-400/10", ponto: "bg-violet-400" },
  { id: "GENSHIN", nome: "Genshin Impact", curto: "Genshin", cor: "border-sky-300/70 bg-sky-300/10", ponto: "bg-sky-300" },
  { id: "ZZZ", nome: "Zenless Zone Zero", curto: "ZZZ", cor: "border-amber-300/70 bg-amber-300/10", ponto: "bg-amber-300" },
  { id: "WUWA", nome: "Wuthering Waves", curto: "WuWa", cor: "border-emerald-300/70 bg-emerald-300/10", ponto: "bg-emerald-300" },
  { id: "ENDFIELD", nome: "Arknights: Endfield", curto: "Endfield", cor: "border-rose-300/70 bg-rose-300/10", ponto: "bg-rose-300" },
];

const CDN_DE_ICONES = "https://enka.network";
const DIA = 86_400_000;
const LARGURA_DO_DIA = 24;
const ALTURA_DA_FAIXA = 52;
const ALTURA_DO_TITULO = 26;

type Rotulos = {
  titulo: string;
  todos: string;
  hoje: string;
  semDados: string;
  restam: string;
  personagens: string;
  cones: string;
  armas: string;
  armasECones: string;
  cronica: string;
};

// Uma linha por banner, em ordem cronológica (início, depois fim, depois id).
// Sem reaproveitar linhas, a ordem é sempre a mesma e lê-se de cima para baixo como uma escada.
function empacotar(itens: ItemDaLinha[]) {
  const ordenados = [...itens].sort(
    (a, b) => a.inicio - b.inicio || a.fim - b.fim || a.id.localeCompare(b.id),
  );
  const faixaDe = new Map<string, number>();
  ordenados.forEach((item, i) => faixaDe.set(item.id, i));
  return { quantidade: ordenados.length, faixaDe };
}

export function LinhaDoTempoDeBanners({
  itens,
  jogoInicial,
  inicioDaEscala,
  rotulos,
  locale,
}: {
  itens: ItemDaLinha[];
  // Jogo já escolhido quando a página abre com ?jogo=
  jogoInicial?: string;
  // Meia-noite (UTC) do primeiro dia mostrado
  inicioDaEscala: number;
  rotulos: Rotulos;
  locale: string;
}) {
  const [jogo, setJogo] = useState<string>(
    jogoInicial && JOGOS.some((j) => j.id === jogoInicial) ? jogoInicial : "TODOS",
  );
  // A hora atual só existe no navegador: começa vazia para não divergir do servidor
  const [agora, setAgora] = useState<number | null>(null);
  const rolagem = useRef<HTMLDivElement>(null);

  const comDados = useMemo(() => new Set(itens.map((i) => i.jogo)), [itens]);

  const layout = useMemo(() => {
    const visiveis = itens.filter((i) => jogo === "TODOS" || i.jogo === jogo);
    const personagens = visiveis.filter((i) => i.tipo === "personagem");
    const cones = visiveis.filter((i) => i.tipo === "arma");
    const cronicas = visiveis.filter((i) => i.tipo === "cronica");
    const a = empacotar(personagens);
    const b = empacotar(cones);
    const c = empacotar(cronicas);
    const topoPersonagens = ALTURA_DO_TITULO;
    const topoCones = topoPersonagens + a.quantidade * ALTURA_DA_FAIXA + ALTURA_DO_TITULO;
    const topoCronicas = topoCones + b.quantidade * ALTURA_DA_FAIXA + ALTURA_DO_TITULO;
    const altura = topoCronicas + c.quantidade * ALTURA_DA_FAIXA + 8;
    const fim = Math.max(inicioDaEscala + 30 * DIA, ...visiveis.map((i) => i.fim));
    return {
      personagens, cones, cronicas, a, b, c,
      topoPersonagens, topoCones, topoCronicas, altura, fim,
    };
  }, [itens, jogo, inicioDaEscala]);

  useEffect(() => {
    setAgora(Date.now());
    const timer = setInterval(() => setAgora(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  // Abre já perto de hoje
  const rolou = useRef(false);
  useEffect(() => {
    if (agora === null || rolou.current || !rolagem.current) return;
    rolou.current = true;
    const x = ((agora - inicioDaEscala) / DIA) * LARGURA_DO_DIA - 60;
    rolagem.current.scrollLeft = Math.max(0, x);
  }, [agora, inicioDaEscala]);

  const dias = Math.ceil((layout.fim - inicioDaEscala) / DIA) + 1;
  const largura = dias * LARGURA_DO_DIA;
  const px = (momento: number) => ((momento - inicioDaEscala) / DIA) * LARGURA_DO_DIA;
  const mes = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const dataCurta = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });

  function barra(item: ItemDaLinha, topo: number, faixa: number) {
    const config = JOGOS.find((j) => j.id === item.jogo);
    const restam =
      agora !== null && item.inicio <= agora && item.fim > agora
        ? Math.ceil((item.fim - agora) / DIA)
        : null;
    const passou = agora !== null && item.fim <= agora;
    const periodo = `${dataCurta.format(item.inicio)} – ${dataCurta.format(item.fim)}`;
    return (
      <li
        key={item.id}
        title={[item.titulo, item.subtitulo, periodo].filter(Boolean).join(" · ")}
        className={`absolute overflow-clip rounded-[10px] border ${config?.cor ?? "border-luz bg-white/5"} ${passou ? "opacity-55" : ""}`}
        style={{
          left: px(item.inicio),
          width: Math.max(px(item.fim) - px(item.inicio) - 3, 16),
          top: topo + faixa * ALTURA_DA_FAIXA + 4,
          height: ALTURA_DA_FAIXA - 8,
        }}
      >
        {/* sticky: o conteúdo acompanha a rolagem e o nome nunca fica escondido */}
        <div className="sticky left-1 flex h-full w-max max-w-[260px] items-center gap-2 p-1 pr-3">
          <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-black/30">
            {item.iconPath ? (
              <Image
                src={`${CDN_DE_ICONES}${item.iconPath}`}
                alt=""
                fill
                sizes="36px"
                className={item.tipo === "arma" ? "object-contain p-0.5" : "object-cover object-top"}
              />
            ) : null}
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-bold">{item.titulo}</span>
            <span className="truncate text-[11px] text-texto-suave">
              {[item.subtitulo, periodo].filter(Boolean).join(" · ")}
              {restam !== null && ` · ${rotulos.restam.replace("{n}", String(restam))}`}
            </span>
          </span>
        </div>
      </li>
    );
  }

  return (
    <section className="flex flex-col gap-3" aria-label={rotulos.titulo}>
      <h2 className="font-display text-xl">{rotulos.titulo}</h2>

      <div className="flex flex-wrap gap-2" role="group" aria-label={rotulos.titulo}>
        {[{ id: "TODOS", curto: rotulos.todos, nome: rotulos.todos, ponto: "" }, ...JOGOS].map((j) => {
          const ativo = jogo === j.id;
          const desativado = j.id !== "TODOS" && !comDados.has(j.id);
          return (
            <button
              key={j.id}
              type="button"
              disabled={desativado}
              aria-pressed={ativo}
              title={desativado ? rotulos.semDados : j.nome}
              onClick={() => setJogo(j.id)}
              className={`flex min-h-11 items-center gap-2 rounded-full px-[15px] text-[13px] font-semibold disabled:opacity-40 md:min-h-[34px] ${
                ativo ? "bg-texto text-fundo" : "vidro border border-luz text-texto"
              }`}
            >
              {j.ponto && <span className={`h-2.5 w-2.5 rounded-full ${j.ponto}`} aria-hidden="true" />}
              {j.curto}
            </button>
          );
        })}
      </div>

      <div ref={rolagem} className="vidro overflow-x-auto rounded-[20px] border border-luz">
        <div className="relative" style={{ width: largura }}>
          {/* Régua: o mês vai no começo de cada mês e os dias ficam discretos */}
          <div className="relative h-10 border-b border-luz" aria-hidden="true">
            {Array.from({ length: dias }, (_, i) => {
              const d = new Date(inicioDaEscala + i * DIA);
              const primeiro = d.getUTCDate() === 1;
              return (
                <div key={i} className="absolute top-0 h-full" style={{ left: i * LARGURA_DO_DIA, width: LARGURA_DO_DIA }}>
                  {(primeiro || i === 0) && (
                    <span className="absolute top-1 left-1 text-[11px] font-bold whitespace-nowrap text-primaria-clara capitalize">
                      {mes.format(d)}
                    </span>
                  )}
                  {(d.getUTCDate() % 5 === 0 || primeiro) && (
                    <span className="absolute bottom-1 w-full text-center text-[10px] text-texto-suave">
                      {d.getUTCDate()}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Uma linha vertical fraca por semana */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-10 bottom-0"
            style={{
              backgroundImage: "linear-gradient(to right, var(--borda) 1px, transparent 1px)",
              backgroundSize: `${LARGURA_DO_DIA * 7}px 100%`,
              opacity: 0.4,
            }}
          />

          <div className="relative" style={{ height: layout.altura }}>
            <div className="absolute inset-x-0 top-1 h-5">
              <p className="sticky left-3 w-max text-xs font-bold tracking-wide text-texto-suave uppercase">
                {rotulos.personagens}
              </p>
            </div>
            <ul>{layout.personagens.map((i) => barra(i, layout.topoPersonagens, layout.a.faixaDe.get(i.id) ?? 0))}</ul>

            {layout.cones.length > 0 && (
              <>
                <div
                  className="absolute inset-x-0 h-5"
                  style={{ top: layout.topoCones - ALTURA_DO_TITULO + 4 }}
                >
                  <p className="sticky left-3 w-max text-xs font-bold tracking-wide text-texto-suave uppercase">
                    {jogo === "GENSHIN"
                      ? rotulos.armas
                      : jogo === "HSR"
                        ? rotulos.cones
                        : rotulos.armasECones}
                  </p>
                </div>
                <ul>{layout.cones.map((i) => barra(i, layout.topoCones, layout.b.faixaDe.get(i.id) ?? 0))}</ul>
              </>
            )}

            {layout.cronicas.length > 0 && (
              <>
                <div
                  className="absolute inset-x-0 h-5"
                  style={{ top: layout.topoCronicas - ALTURA_DO_TITULO + 4 }}
                >
                  <p className="sticky left-3 w-max text-xs font-bold tracking-wide text-texto-suave uppercase">
                    {rotulos.cronica}
                  </p>
                </div>
                <ul>{layout.cronicas.map((i) => barra(i, layout.topoCronicas, layout.c.faixaDe.get(i.id) ?? 0))}</ul>
              </>
            )}

            {/* Linha de hoje */}
            {agora !== null && agora >= inicioDaEscala && agora <= layout.fim && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 w-px bg-perigo/70"
                style={{ left: px(agora) }}
              >
                <span className="absolute top-0 -translate-x-1/2 rounded-full bg-perigo px-2 text-[10px] font-bold text-white">
                  {rotulos.hoje}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
