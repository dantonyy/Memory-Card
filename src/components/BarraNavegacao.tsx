"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { IconePixel, type NomeIcone } from "./IconePixel";

// Menu do celular: uma pílula flutuante embaixo. No computador o menu fica no
// topo (Cabecalho), por isso aqui tem md:hidden.
const itens: { href: string; chave: string; icone: NomeIcone }[] = [
  { href: "/", chave: "inicio", icone: "inicio" },
  { href: "/jogos", chave: "jogos", icone: "jogos" },
  { href: "/registrar", chave: "registrar", icone: "mais" },
  { href: "/comunidade", chave: "comunidade", icone: "comunidade" },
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

export function BarraNavegacao() {
  const t = useTranslations("Navegacao");
  const caminho = usePathname();

  // No servidor não há memória da aba: o primeiro desenho usa null
  const lembrada = useSyncExternalStore(assinar, lerSecao, () => null);

  // Páginas que não são uma seção do menu: a de um jogo e a de um perfil
  const ehPaginaSecundaria =
    caminho.startsWith("/jogos/") || caminho.startsWith("/u/");
  // A Biblioteca agora é uma aba do perfil
  const hrefDaRota = caminho.startsWith("/biblioteca")
    ? "/perfil"
    : itens.find((item) =>
        item.href === "/" ? caminho === "/" : caminho.startsWith(item.href),
      )?.href;

  // Em qualquer seção "de verdade", guarda qual é (Registrar é uma ação, não conta)
  useEffect(() => {
    if (!ehPaginaSecundaria && hrefDaRota && hrefDaRota !== "/registrar") {
      guardarSecao(hrefDaRota);
    }
  }, [ehPaginaSecundaria, hrefDaRota]);

  // Em página secundária, vale a seção de onde a pessoa veio (ou Jogos, se não houver)
  const hrefAtivo = ehPaginaSecundaria ? (lembrada ?? "/jogos") : hrefDaRota;

  return (
    <nav
      aria-label={t("principal")}
      className="fixed inset-x-3 bottom-4 z-40 rounded-full bg-cartao-2 p-1.5 shadow-[0_8px_24px_var(--sombra)] md:hidden"
    >
      <ul className="grid grid-cols-5 gap-0.5">
        {itens.map((item) => {
          const ativo = item.href === hrefAtivo;
          const acao = item.href === "/registrar";

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={ativo ? "page" : undefined}
                className={`flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-full text-[10px] ${
                  ativo
                    ? "bg-primaria font-bold text-sobre-primaria"
                    : acao
                      ? "border-[1.5px] border-primaria font-bold text-primaria-clara"
                      : "font-semibold text-texto-suave"
                }`}
              >
                <IconePixel nome={item.icone} tamanho={22} />
                {t(item.chave)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
