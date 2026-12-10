"use client";

import { useEffect, useSyncExternalStore, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { IconePixel, type NomeIcone } from "./IconePixel";
import "./BarraNavegacao.css";

const itens: { href: string; chave: string; icone: NomeIcone }[] = [
  { href: "/", chave: "inicio", icone: "inicio" },
  { href: "/jogos", chave: "jogos", icone: "jogos" },
  { href: "/biblioteca", chave: "biblioteca", icone: "biblioteca" },
  { href: "/perfil", chave: "perfil", icone: "perfil" },
];

// A última seção visitada fica guardada na aba, para a página de um jogo ou de um
// perfil marcar no menu a seção de onde a pessoa veio.
const CHAVE_DA_SECAO = "secao-do-menu";
const EVENTO_DA_SECAO = "secao-do-menu-mudou";

function assinar(aoMudar: () => void) {
  window.addEventListener(EVENTO_DA_SECAO, aoMudar);
  return () => window.removeEventListener(EVENTO_DA_SECAO, aoMudar);
}

function lerSecao(): string | null {
  try {
    return sessionStorage.getItem(CHAVE_DA_SECAO);
  } catch {
    return null;
  }
}

// Também usada pelo MarcarSecaoPerfil (página do próprio perfil)
export function guardarSecao(href: string) {
  try {
    if (sessionStorage.getItem(CHAVE_DA_SECAO) === href) return;
    sessionStorage.setItem(CHAVE_DA_SECAO, href);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(EVENTO_DA_SECAO));
}

const CHAVE_DO_MENU = "menu-lateral";

// Esconde ou mostra o menu lateral (só vale no desktop). O estado fica no
// atributo data-menu do <html>, que o CSS lê, e é guardado no navegador.
function alternarMenu() {
  const raiz = document.documentElement;
  const estavaOculto = raiz.dataset.menu === "oculto";
  if (estavaOculto) {
    delete raiz.dataset.menu;
  } else {
    raiz.dataset.menu = "oculto";
  }
  try {
    localStorage.setItem(CHAVE_DO_MENU, estavaOculto ? "visivel" : "oculto");
  } catch {
    // Sem armazenamento: o menu muda, só não lembra na próxima visita
  }
}

export function BarraNavegacao() {
  const t = useTranslations("Navegacao");
  const caminho = usePathname();

  // No servidor não há memória da aba: o primeiro desenho usa null
  const lembrada = useSyncExternalStore(assinar, lerSecao, () => null);

  // Páginas que não são uma seção do menu: a de um jogo e a de um perfil
  const ehPaginaSecundaria =
    caminho.startsWith("/jogos/") || caminho.startsWith("/u/");
  const hrefDaRota = itens.find((item) =>
    item.href === "/" ? caminho === "/" : caminho.startsWith(item.href),
  )?.href;

  // Em qualquer seção "de verdade", guarda qual é
  useEffect(() => {
    if (!ehPaginaSecundaria && hrefDaRota) guardarSecao(hrefDaRota);
  }, [ehPaginaSecundaria, hrefDaRota]);

  // Em página secundária, vale a seção de onde a pessoa veio (ou Jogos, se não houver)
  const hrefAtivo = ehPaginaSecundaria ? (lembrada ?? "/jogos") : hrefDaRota;
  const indiceAtivo = itens.findIndex((item) => item.href === hrefAtivo);

  const estilo = {
    "--indice": indiceAtivo,
    "--total": itens.length,
  } as CSSProperties;

  return (
    <>
      <nav
        aria-label={t("principal")}
        style={estilo}
        className="barra-navegacao fixed inset-x-4 bottom-4 z-40 h-[72px] md:inset-x-auto md:top-5 md:bottom-5 md:left-5 md:h-auto md:w-[84px]"
      >
        {/* Fundo: a sombra fica numa camada própria para seguir o formato do entalhe */}
        <div
          aria-hidden="true"
          className="absolute inset-0 [filter:drop-shadow(0_8px_18px_var(--sombra))]"
        >
          <div
            className={`absolute inset-0 rounded-[28px] bg-cartao md:rounded-[32px] ${
              indiceAtivo >= 0 ? "nav-entalhe" : ""
            }`}
          />
        </div>

        {/* Logo (só no desktop) */}
        <div
          aria-hidden="true"
          className="caixa-pixel absolute top-[26px] left-[18px] hidden size-[42px] items-center justify-center bg-primaria text-sobre-primaria md:flex"
        >
          <IconePixel nome="jogos" tamanho={26} />
        </div>

        <ul className="absolute inset-0 grid grid-cols-4 md:top-24 md:bottom-auto md:grid-cols-1 md:auto-rows-[84px]">
          {itens.map((item, indice) => {
            const ativo = indice === indiceAtivo;

            if (ativo) {
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current="page"
                    className="relative flex h-full flex-col items-center justify-center gap-1.5 pt-1.5 text-xs font-bold text-texto md:pt-0"
                  >
                    {/* Círculo do item ativo, dentro do entalhe da barra */}
                    <span
                      aria-hidden="true"
                      className="absolute -top-5 left-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-full bg-cartao text-primaria shadow-suave md:top-1/2 md:right-[-16px] md:left-auto md:translate-x-0 md:-translate-y-1/2"
                    >
                      <IconePixel nome={item.icone} tamanho={28} />
                      <span className="absolute top-2 right-2 size-1.5 bg-destaque" />
                    </span>
                    <span aria-hidden="true" className="h-6 md:hidden" />
                    <span className="md:sr-only">{t(item.chave)}</span>
                  </Link>
                </li>
              );
            }

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex h-full flex-col items-center justify-center gap-1.5 pt-1.5 text-xs font-semibold text-texto-suave md:pt-0"
                >
                  <IconePixel nome={item.icone} tamanho={24} />
                  <span className="md:sr-only">{t(item.chave)}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Esconder o menu (só no desktop) */}
        <button
          type="button"
          onClick={alternarMenu}
          title={t("esconderMenu")}
          aria-label={t("esconderMenu")}
          className="absolute bottom-4 left-1/2 hidden size-10 -translate-x-1/2 items-center justify-center rounded-full bg-cartao-2 text-texto-suave md:flex"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
      </nav>

      {/* Aba na borda da tela para trazer o menu de volta (o CSS só a mostra com o menu escondido) */}
      <button
        type="button"
        onClick={alternarMenu}
        title={t("mostrarMenu")}
        aria-label={t("mostrarMenu")}
        className="botao-mostrar-menu fixed top-1/2 left-0 z-40 h-14 w-7 -translate-y-1/2 items-center justify-center rounded-r-2xl bg-cartao text-texto shadow-suave"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>
    </>
  );
}
