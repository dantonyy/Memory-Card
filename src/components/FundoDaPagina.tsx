"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const semAssinatura = () => () => {};

// Camada de fundo da janela inteira, atrás de tudo: a arte aparece forte no alto
// e vai sumindo até a cor do fundo, para o texto embaixo continuar legível.
// Vai direto para o <body> (portal) porque a animação de troca de página prende
// elementos "fixed" dentro da própria página, e o fundo precisa ocupar a tela toda.
export function FundoDaPagina({
  gradiente,
  imagem,
  nitida = false,
}: {
  // CSS de um gradiente pronto (quando a capa é um gradiente)
  gradiente?: string;
  // Endereço da arte do jogo (quando a capa é de um jogo)
  imagem?: string;
  // true = arte larga, nítida (arte oficial); false = capa vertical, aberta e desfocada
  nitida?: boolean;
}) {
  // false no servidor e na primeira pintura; true no navegador
  const noNavegador = useSyncExternalStore(
    semAssinatura,
    () => true,
    () => false,
  );
  if (!noNavegador) return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {imagem ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imagem}
          alt=""
          className={
            nitida
              ? "absolute inset-0 size-full object-cover object-top opacity-70"
              : "absolute inset-0 size-full scale-125 object-cover opacity-60 blur-2xl"
          }
        />
      ) : (
        <div
          className="absolute inset-0 opacity-60"
          style={{ background: gradiente }}
        />
      )}
      {/* Esmaecimento: quase nada no alto, quase a cor do fundo embaixo */}
      <div className="absolute inset-0 bg-linear-to-b from-fundo/0 via-fundo/55 to-fundo/90" />
    </div>,
    document.body,
  );
}
