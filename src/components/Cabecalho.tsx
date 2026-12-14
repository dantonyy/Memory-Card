import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CampoBusca } from "./CampoBusca";
import { IconePixel } from "./IconePixel";
import { LinkDoTopo } from "./LinkDoTopo";
import { Logo } from "./Logo";
import { MenuUsuario } from "./MenuUsuario";
import { Notificacoes } from "./Notificacoes";

// Páginas que a busca do topo sabe achar
const DESTINOS_DA_BUSCA = [
  { chave: "inicio", href: "/" },
  { chave: "jogos", href: "/jogos" },
  { chave: "biblioteca", href: "/biblioteca" },
  { chave: "comunidade", href: "/comunidade" },
  { chave: "noticias", href: "/noticias" },
  { chave: "configuracoes", href: "/configuracoes" },
  { chave: "aparencia", href: "/configuracoes" },
  { chave: "conexoes", href: "/configuracoes?secao=conexoes" },
] as const;

export async function Cabecalho() {
  const tBusca = await getTranslations("BuscaGlobal");
  const t = await getTranslations("Navegacao");
  const tBeta = await getTranslations("Beta");

  // Rótulos e palavras-chave já traduzidos: o filtro roda no navegador
  const destinos = DESTINOS_DA_BUSCA.map((destino) => ({
    href: destino.href,
    rotulo: tBusca(`destinos.${destino.chave}.rotulo`),
    palavras: tBusca(`destinos.${destino.chave}.palavras`),
  }));

  // Celular: logo + controles em cima, busca embaixo.
  // Computador: tudo em uma linha, como menu do site.
  return (
    <header className="flex flex-wrap items-center gap-3 px-4 py-3 md:flex-nowrap md:gap-4 md:border-b md:border-borda md:px-6">
      <div className="flex shrink-0 items-center gap-1.5">
        {/* Logo: leva ao Início */}
        <Link href="/" className="flex min-h-11 items-center gap-2">
          <Logo tamanho={36} />
          <span className="sr-only font-display text-xl font-bold sm:not-sr-only md:sr-only lg:not-sr-only">
            Memory<span className="text-primaria-clara">Card</span>
          </span>
        </Link>
        {/* Selo de versão de testes: leva à Ajuda, para relatar problemas */}
        <Link
          href="/fale-conosco"
          title={tBeta("dica")}
          className="flex min-h-11 items-center"
        >
          <span className="rounded-full border border-primaria px-2 py-0.5 text-[10px] font-bold tracking-wide text-primaria-clara uppercase">
            {tBeta("selo")}
          </span>
          <span className="sr-only">{tBeta("dica")}</span>
        </Link>
      </div>

      <div className="hidden md:block">
        <Suspense fallback={null}>
          <LinkDoTopo href="/jogos" texto={t("jogos")} />
        </Suspense>
      </div>

      <div className="hidden md:block">
        <Suspense fallback={null}>
          <LinkDoTopo href="/comunidade" texto={t("comunidade")} />
        </Suspense>
      </div>

      <div className="hidden md:block">
        <Suspense fallback={null}>
          <LinkDoTopo href="/noticias" texto={t("noticias")} />
        </Suspense>
      </div>

      <div className="order-last w-full md:order-none md:w-auto md:min-w-0 md:flex-1">
        <CampoBusca destinos={destinos} />
      </div>

      <Link
        href="/registrar"
        className="hidden h-11 shrink-0 items-center gap-1.5 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria md:flex"
      >
        <IconePixel nome="mais" tamanho={18} />
        {t("registrarJogo")}
      </Link>

      <div className="ml-auto flex items-center gap-4 md:ml-0">
        {/* O sino lê o endereço da página (usePathname): no build de produção isso
            precisa ficar dentro de <Suspense> */}
        <Suspense fallback={null}>
          <Notificacoes />
        </Suspense>
        <MenuUsuario />
      </div>
    </header>
  );
}
