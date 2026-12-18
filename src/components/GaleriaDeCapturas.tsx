"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

const semAssinatura = () => () => {};

type Captura = { miniatura: string; grande: string };

type Textos = {
  titulo: string;
  abrir: string; // modelo com {n}
  fechar: string;
  anterior: string;
  proxima: string;
  contagem: string; // modelo com {n} e {total}
};

// Faixa de capturas que rola para o lado. Clicar abre a imagem grande numa janela
// por cima da página, com setas (ou ← →), Esc para fechar e deslizar no celular.
export function GaleriaDeCapturas({
  capturas,
  textos,
}: {
  capturas: Captura[];
  textos: Textos;
}) {
  const [aberta, setAberta] = useState<number | null>(null);
  const botaoDeOrigem = useRef<HTMLElement | null>(null);
  const botaoFechar = useRef<HTMLButtonElement>(null);
  const faixa = useRef<HTMLUListElement>(null);
  const [podeVoltar, setPodeVoltar] = useState(false);
  const [podeAvancar, setPodeAvancar] = useState(false);
  const toqueInicial = useRef<number | null>(null);
  const noNavegador = useSyncExternalStore(
    semAssinatura,
    () => true,
    () => false,
  );
  const total = capturas.length;

  const fechar = useCallback(() => {
    setAberta(null);
    botaoDeOrigem.current?.focus();
  }, []);
  const ir = useCallback(
    (passo: number) =>
      setAberta((atual) =>
        atual === null ? null : (atual + passo + total) % total,
      ),
    [total],
  );

  // Mostra as setas da faixa só quando há mais capturas para os lados
  const medirFaixa = useCallback(() => {
    const el = faixa.current;
    if (!el) return;
    setPodeVoltar(el.scrollLeft > 4);
    setPodeAvancar(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    medirFaixa();
    window.addEventListener("resize", medirFaixa);
    return () => window.removeEventListener("resize", medirFaixa);
  }, [medirFaixa, total]);

  function rolar(sentido: number) {
    const el = faixa.current;
    if (!el) return;
    el.scrollBy({ left: sentido * el.clientWidth * 0.8, behavior: "smooth" });
  }

  useEffect(() => {
    if (aberta === null) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botaoFechar.current?.focus();

    function aoApertar(evento: KeyboardEvent) {
      if (evento.key === "Escape") fechar();
      else if (evento.key === "ArrowLeft") ir(-1);
      else if (evento.key === "ArrowRight") ir(1);
    }
    window.addEventListener("keydown", aoApertar);
    return () => {
      document.body.style.overflow = anterior;
      window.removeEventListener("keydown", aoApertar);
    };
  }, [aberta, fechar, ir]);

  const botaoRedondo =
    "vidro flex size-11 items-center justify-center rounded-full border border-luz text-xl text-texto hover:border-primaria-clara focus-visible:ring-2 focus-visible:ring-primaria-clara";

  return (
    <>
      <div className="relative">
      {podeVoltar && (
        <button
          type="button"
          onClick={() => rolar(-1)}
          aria-label={textos.anterior}
          className={`${botaoRedondo} absolute top-[73px] left-2 z-10 max-md:hidden -translate-y-1/2`}
        >
          <span aria-hidden="true">‹</span>
        </button>
      )}
      {podeAvancar && (
        <button
          type="button"
          onClick={() => rolar(1)}
          aria-label={textos.proxima}
          className={`${botaoRedondo} absolute top-[73px] right-2 z-10 max-md:hidden -translate-y-1/2`}
        >
          <span aria-hidden="true">›</span>
        </button>
      )}
      <ul
        ref={faixa}
        onScroll={medirFaixa}
        className="-mr-4 flex snap-x gap-3 overflow-x-auto pr-4 pb-2 [scrollbar-width:none] md:mr-0 md:pr-0"
      >
        {capturas.map((captura, indice) => (
          <li key={captura.grande} className="flex-none snap-start">
            <button
              type="button"
              onClick={(evento) => {
                botaoDeOrigem.current = evento.currentTarget;
                setAberta(indice);
              }}
              aria-label={textos.abrir.replace("{n}", String(indice + 1))}
              className="group relative block h-[146px] w-[260px] cursor-zoom-in overflow-hidden rounded-2xl border border-luz bg-cartao-2"
            >
              <Image
                src={captura.miniatura}
                alt=""
                fill
                sizes="260px"
                className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>
      </div>

      {/* Vai para o <body>: a animação de troca de página prende elementos "fixed" */}
      {noNavegador &&
        aberta !== null &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={textos.titulo}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-fundo/90 p-4 backdrop-blur-md md:p-10"
            onClick={fechar}
            onTouchStart={(e) => {
              toqueInicial.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (toqueInicial.current === null) return;
              const diferenca = e.changedTouches[0].clientX - toqueInicial.current;
              toqueInicial.current = null;
              if (Math.abs(diferenca) > 50) ir(diferenca > 0 ? -1 : 1);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={capturas[aberta].grande}
              alt=""
              onClick={(e) => e.stopPropagation()}
              className="max-h-full max-w-full rounded-2xl border border-luz object-contain shadow-2xl"
            />

            <button
              ref={botaoFechar}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fechar();
              }}
              aria-label={textos.fechar}
              className={`${botaoRedondo} absolute! top-4 right-4`}
            >
              <span aria-hidden="true">✕</span>
            </button>

            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    ir(-1);
                  }}
                  aria-label={textos.anterior}
                  className={`${botaoRedondo} absolute! left-3 top-1/2 -translate-y-1/2 md:left-6`}
                >
                  <span aria-hidden="true">‹</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    ir(1);
                  }}
                  aria-label={textos.proxima}
                  className={`${botaoRedondo} absolute! right-3 top-1/2 -translate-y-1/2 md:right-6`}
                >
                  <span aria-hidden="true">›</span>
                </button>
              </>
            )}

            <p
              aria-live="polite"
              className="vidro absolute! bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-luz px-4 py-1.5 text-[13px] font-semibold text-texto"
            >
              {textos.contagem
                .replace("{n}", String(aberta + 1))
                .replace("{total}", String(total))}
            </p>
          </div>,
          document.body,
        )}
    </>
  );
}
