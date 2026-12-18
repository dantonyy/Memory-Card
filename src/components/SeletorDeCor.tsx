"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CORES_DO_TEXTO } from "@/lib/corpo-da-postagem";
import { Botao } from "./ui/Botao";
import { classeCampo } from "./ui/estilos";

type Hsv = { h: number; s: number; v: number }; // h: 0 a 360; s e v: 0 a 1

const limitar = (n: number) => Math.min(1, Math.max(0, n));

function hsvParaHex({ h, s, v }: Hsv): string {
  const canal = (n: number) => {
    const k = (n + h / 60) % 6;
    const x = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(x * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${canal(5)}${canal(3)}${canal(1)}`.toUpperCase();
}

function hexParaHsv(hex: string, horaAtual: number): Hsv {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
    if (h < 0) h += 360;
  } else {
    // Cinza, branco ou preto não têm matiz: mantém o que estava na barra
    h = horaAtual;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

const ehHex = (texto: string) => /^#[0-9a-fA-F]{6}$/.test(texto);
const COR_INICIAL = "#A78BFA";

// Seletor de cor do editor: quadrado de tom e brilho, barra de matiz, código hex
// e cores de atalho. A cor vale na hora, no texto selecionado.
export function SeletorDeCor({
  valor,
  aoEscolher,
  aoLimpar,
}: {
  // Cor do texto onde está o cursor (vazio = sem cor)
  valor: string;
  aoEscolher: (hex: string) => void;
  aoLimpar: () => void;
}) {
  const t = useTranslations("Comunidade");
  const [aberto, setAberto] = useState(false);
  const [hsv, setHsv] = useState<Hsv>(() => hexParaHsv(COR_INICIAL, 0));
  const [hex, setHex] = useState(COR_INICIAL);
  const botao = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);

  // Clicar fora ou apertar Esc fecha
  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e: PointerEvent) => {
      const alvo = e.target as globalThis.Node;
      if (!painel.current?.contains(alvo) && !botao.current?.contains(alvo)) {
        setAberto(false);
      }
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  function abrir() {
    if (!aberto) {
      const inicial = ehHex(valor) ? valor.toUpperCase() : COR_INICIAL;
      setHsv(hexParaHsv(inicial, hsv.h));
      setHex(inicial);
    }
    setAberto(!aberto);
  }

  function mudar(novo: Hsv) {
    const cor = hsvParaHex(novo);
    setHsv(novo);
    setHex(cor);
    aoEscolher(cor);
  }

  function escolherPronta(cor: string) {
    setHsv(hexParaHsv(cor, hsv.h));
    setHex(cor);
    aoEscolher(cor);
  }

  function arrastar(e: React.PointerEvent<HTMLDivElement>) {
    const caixa = e.currentTarget.getBoundingClientRect();
    mudar({
      h: hsv.h,
      s: limitar((e.clientX - caixa.left) / caixa.width),
      v: 1 - limitar((e.clientY - caixa.top) / caixa.height),
    });
  }

  const emUso = ehHex(valor) ? valor : null;

  return (
    <>
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-label={t("editorCorSeletor")}
        title={t("editorCorSeletor")}
        // Não tira o foco do texto ao clicar na barra
        onMouseDown={(e) => e.preventDefault()}
        onClick={abrir}
        className="flex h-11 items-center gap-2 rounded-controle px-3 text-sm font-bold text-texto-suave hover:bg-cartao-2 hover:text-texto aria-expanded:bg-cartao-2 md:h-9"
      >
        <span
          aria-hidden="true"
          className="h-5 w-5 rounded-full ring-1 ring-borda"
          style={{
            background:
              emUso ??
              "conic-gradient(#f87171, #facc15, #4ade80, #22d3ee, #60a5fa, #f472b6, #f87171)",
          }}
        />
        {t("editorCorRotulo")}
      </button>

      {aberto && (
        <div
          ref={painel}
          role="dialog"
          aria-label={t("editorCorSeletor")}
          // Acompanha a barra: no celular ocupa a largura toda; no desktop, um painel
          className="absolute top-full right-1 left-1 z-20 mt-1 flex flex-col gap-3 rounded-cartao border border-borda bg-cartao p-4 shadow-suave sm:right-auto sm:w-72"
        >
          {/* O quadrado: esquerda = cinza, direita = cor viva; em cima = claro, embaixo = escuro */}
          <div
            aria-hidden="true"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              arrastar(e);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) arrastar(e);
            }}
            className="relative h-40 w-full cursor-crosshair touch-none rounded-controle"
            style={{
              backgroundColor: hsvParaHex({ h: hsv.h, s: 1, v: 1 }),
              backgroundImage:
                "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)",
            }}
          >
            <span
              className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: hex,
              }}
            />
          </div>

          <input
            type="range"
            min={0}
            max={360}
            value={Math.round(hsv.h)}
            onChange={(e) => mudar({ ...hsv, h: Number(e.target.value) })}
            aria-label={t("editorTom")}
            className="h-4 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-transparent [&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
            style={{
              background:
                "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)",
            }}
          />

          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-9 w-9 shrink-0 rounded-controle ring-1 ring-borda"
              style={{ backgroundColor: hex }}
            />
            <input
              type="text"
              value={hex}
              maxLength={7}
              spellCheck={false}
              autoComplete="off"
              aria-label={t("editorHex")}
              onChange={(e) => {
                const texto = e.target.value.startsWith("#")
                  ? e.target.value
                  : `#${e.target.value}`;
                setHex(texto.toUpperCase());
                if (ehHex(texto)) {
                  setHsv(hexParaHsv(texto, hsv.h));
                  aoEscolher(texto.toUpperCase());
                }
              }}
              // Enter no campo não publica o texto sem querer
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
              className={`min-w-0 flex-1 font-mono ${classeCampo}`}
            />
          </div>

          <ul className="flex flex-wrap gap-1.5">
            {CORES_DO_TEXTO.map((cor) => (
              <li key={cor}>
                <button
                  type="button"
                  aria-label={t("editorCor", { cor })}
                  title={cor}
                  aria-pressed={hex === cor}
                  onClick={() => escolherPronta(cor)}
                  className="h-9 w-9 rounded-full ring-1 ring-borda aria-pressed:ring-2 aria-pressed:ring-primaria"
                  style={{ backgroundColor: cor }}
                />
              </li>
            ))}
          </ul>

          <div className="flex justify-between gap-2">
            <Botao
              onClick={() => {
                aoLimpar();
                setAberto(false);
              }}
            >
              {t("editorSemCor")}
            </Botao>
            <Botao variante="primario" onClick={() => setAberto(false)}>
              {t("editorFechar")}
            </Botao>
          </div>
        </div>
      )}
    </>
  );
}
