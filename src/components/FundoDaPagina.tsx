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
              ? "absolute inset-0 size-full scale-105 object-cover object-top opacity-45 blur-[3px]"
              : "absolute inset-0 size-full scale-125 object-cover opacity-60 blur-2xl"
          }
        />
      ) : (
        <div
          className="absolute inset-0 opacity-60"
          style={{ background: gradiente }}
        />
      )}
      {/* Esmaecimento: a arte fica mais forte no alto e some até a cor do fundo */}
      <div className="absolute inset-0 bg-linear-to-b from-fundo/35 via-fundo/70 to-fundo/92" />
      {/* Escurece o miolo, onde ficam os textos, e deixa as bordas mais soltas */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_80%_at_50%_45%,rgba(10,9,22,.55),transparent)]" />
    </div>,
    document.body,
  );
}
