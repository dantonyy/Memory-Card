"use client";

import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import { Link, usePathname } from "@/i18n/navigation";
import { useSecaoLembrada } from "./BarraNavegacao";
import { BotaoPublicar } from "./BotaoPublicar";
import { IconePixel, type NomeIcone } from "./IconePixel";
import { MenuUsuario } from "./MenuUsuario";

// Menu do computador (protótipo Aurora): barra de vidro flutuante, fixa no MEIO da
// tela. Em telas largas ela flutua FORA da largura do site (na margem esquerda, a
// 20px do conteúdo); quando não há margem sobrando, fica a 20px da janela e o
// conteúdo ganha um recuo (ver layout). O logo, a busca e o sino ficam no topo da
// página (Cabecalho). No celular quem navega é a pílula de baixo (BarraNavegacao).
const itens: { href: string; chave: string; icone: NomeIcone }[] = [
  { href: "/", chave: "inicio", icone: "inicio" },
  { href: "/jogos", chave: "jogos", icone: "jogos" },
  { href: "/comunidade", chave: "comunidade", icone: "comunidade" },
  { href: "/noticias", chave: "noticias", icone: "noticias" },
  { href: "/biblioteca", chave: "biblioteca", icone: "biblioteca" },
  { href: "/conquistas", chave: "conquistas", icone: "trofeu" },
  { href: "/perfil", chave: "perfil", icone: "perfil" },
];

export function BarraLateral() {
  const t = useTranslations("Navegacao");
  const caminho = usePathname();
  const lembrada = useSecaoLembrada();
  const { data: sessao } = authClient.useSession();

  return (
    <nav
      aria-label={t("principal")}
      className="fixed top-1/2 left-[max(1.25rem,calc((100vw-1400px)/2-7.25rem))] z-40 hidden max-h-[calc(100dvh-2rem)] w-24 -translate-y-1/2 flex-col items-center rounded-[32px] border border-luz bg-fundo/80 py-4 shadow-[0_24px_50px_-16px_rgba(0,0,0,.85)] backdrop-blur-2xl md:flex"
    >
      {/* Se a janela for baixa, só a lista rola; Publicar e o perfil ficam sempre à vista */}
      <ul className="flex min-h-0 w-full flex-col items-center gap-1.5 overflow-y-auto px-3 py-1 [scrollbar-width:none]">
        {itens.map((item) => {
          // Na página de um perfil, vale a seção marcada (Perfil ou Biblioteca)
          const ativo =
            item.href === "/"
              ? caminho === "/"
              : caminho.startsWith("/u/")
                ? lembrada === item.href
                : caminho.startsWith(item.href);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={ativo ? "page" : undefined}
                className={`flex w-[72px] flex-col items-center gap-1 rounded-[18px] border pt-2.5 pb-2 text-[11px] transition-colors ${
                  ativo
                    ? "border-primaria-clara/60 bg-linear-to-b from-primaria/55 to-primaria/20 font-bold text-texto shadow-[0_0_16px_color-mix(in_srgb,var(--primaria)_55%,transparent)]"
                    : "border-transparent font-semibold text-texto-suave hover:bg-white/[.08] hover:text-texto"
                }`}
              >
                <IconePixel nome={item.icone} tamanho={22} />
                {t(item.chave)}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="flex shrink-0 flex-col items-center gap-3 pt-3">
        {sessao && <BotaoPublicar />}
        <MenuUsuario variante="barra" />
      </div>
    </nav>
  );
}
