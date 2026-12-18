"use client";

import { useEffect, useState } from "react";

export type SlideDoInicio = { id: string; conteudo: React.ReactNode };

type Rotulos = {
  titulo: string;
  anterior: string;
  proximo: string;
  pausar: string;
  continuar: string;
  irPara: string; // "Ir para o destaque {n}"
};

const INTERVALO = 7000;

// Mostra um destaque por vez e troca sozinho. Para quando a pessoa passa o mouse,
// foca um botão, aperta Pausar ou usa "reduzir movimento" no aparelho.
export function CarrosselDoInicio({
  slides,
  rotulos,
}: {
  slides: SlideDoInicio[];
  rotulos: Rotulos;
}) {
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [sobre, setSobre] = useState(false);
  const [reduzido, setReduzido] = useState(false);

  useEffect(() => {
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduzido(consulta.matches);
    const mudou = () => setReduzido(consulta.matches);
    consulta.addEventListener("change", mudou);
    return () => consulta.removeEventListener("change", mudou);
  }, []);

  const total = slides.length;
  const andando = !pausado && !sobre && !reduzido && total > 1;

  // `atual` na lista reinicia a contagem quando a pessoa troca à mão
  useEffect(() => {
    if (!andando) return;
    const timer = setTimeout(() => setAtual((i) => (i + 1) % total), INTERVALO);
    return () => clearTimeout(timer);
  }, [andando, atual, total]);

  if (total === 0) return null;

  // Controles por cima do slide (vidro fosco que segue o tema), sem rodapé separado
  const botao =
    "flex size-11 items-center justify-center rounded-full bg-cartao/70 text-lg font-bold text-texto backdrop-blur-sm hover:bg-cartao focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria-clara";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={rotulos.titulo}
      className="relative overflow-hidden rounded-cartao bg-cartao shadow-suave"
      onMouseEnter={() => setSobre(true)}
      onMouseLeave={() => setSobre(false)}
      onFocusCapture={() => setSobre(true)}
      onBlurCapture={() => setSobre(false)}
    >
      {/* Todos os slides ficam empilhados na mesma célula: a altura é a do maior, então
          a página não pula. Cada slide estica até preencher a célula inteira (nada de
          faixa vazia embaixo) e a troca é uma transição suave de opacidade */}
      <div className="grid">
        {slides.map((slide, i) => {
          const ativo = i === atual;
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${total}`}
              aria-hidden={!ativo}
              inert={!ativo}
              className={`col-start-1 row-start-1 flex *:min-w-0 *:flex-1 transition-[opacity,visibility] duration-1000 ease-in-out motion-reduce:transition-none ${
                ativo ? "visible opacity-100" : "invisible opacity-0"
              }`}
            >
              {slide.conteudo}
            </div>
          );
        })}
      </div>

      {total > 1 && (
        <>
          {/* Bolinhas embaixo, no centro */}
          <div className="pointer-events-none absolute inset-x-0 bottom-1 flex justify-center">
            <div className="pointer-events-auto flex items-center">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  className="flex min-h-11 min-w-8 items-center justify-center focus-visible:outline-2 focus-visible:outline-primaria-clara"
                  aria-label={rotulos.irPara.replace("{n}", String(i + 1))}
                  aria-current={i === atual}
                  onClick={() => setAtual(i)}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 rounded-full transition-all ${
                      i === atual ? "w-6 bg-primaria" : "w-2 bg-texto/35"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Setas e pausa no canto de baixo */}
          <div className="absolute right-3 bottom-1 flex items-center gap-1.5">
            <button
              type="button"
              className={botao}
              aria-label={rotulos.anterior}
              onClick={() => setAtual((i) => (i - 1 + total) % total)}
            >
              ‹
            </button>
            <button
              type="button"
              className={botao}
              aria-label={rotulos.proximo}
              onClick={() => setAtual((i) => (i + 1) % total)}
            >
              ›
            </button>
            <button
              type="button"
              className={`${botao} text-xs`}
              aria-pressed={pausado}
              aria-label={pausado ? rotulos.continuar : rotulos.pausar}
              onClick={() => setPausado((p) => !p)}
            >
              {pausado ? "▶" : "❚❚"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
