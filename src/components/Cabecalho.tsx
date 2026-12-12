import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { CampoBusca } from "./CampoBusca";
import { Link } from "@/i18n/navigation";
import { Logo } from "./Logo";
import { MenuUsuario } from "./MenuUsuario";
import { Notificacoes } from "./Notificacoes";
import { Saudacao } from "./Saudacao";

// Páginas que a busca do topo sabe achar (o Perfil entra quando a página existir)
const DESTINOS_DA_BUSCA = [
  { chave: "inicio", href: "/" },
  { chave: "jogos", href: "/jogos" },
  { chave: "biblioteca", href: "/biblioteca" },
  { chave: "configuracoes", href: "/configuracoes" },
  { chave: "aparencia", href: "/configuracoes" },
  { chave: "conexoes", href: "/conexoes" },
] as const;

export async function Cabecalho() {
  const tBusca = await getTranslations("BuscaGlobal");

  // Rótulos e palavras-chave já traduzidos: o filtro roda no navegador
  const destinos = DESTINOS_DA_BUSCA.map((destino) => ({
    href: destino.href,
    rotulo: tBusca(`destinos.${destino.chave}.rotulo`),
    palavras: tBusca(`destinos.${destino.chave}.palavras`),
  }));

  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3 md:flex-nowrap md:gap-4 md:px-6 md:pt-5">
      {/* Logo: só no celular (no desktop ele já está na barra lateral). Leva ao Início. */}
      <Link href="/" className="order-1 flex min-h-11 items-center gap-2 md:hidden">
        <Logo tamanho={36} />
        <span className="sr-only font-display text-xl font-bold sm:not-sr-only">
          Memory<span className="text-primaria-clara">Card</span>
        </span>
      </Link>

      {/* Controles: no celular ficam na primeira linha; no desktop, à direita.
          Idioma e tema ficam em Configurações > Aparência. */}
      <div className="order-2 ml-auto flex items-center gap-4 md:order-3 md:gap-5">
        {/* O sino lê o endereço da página (usePathname): no build de produção isso
            precisa ficar dentro de <Suspense> */}
        <Suspense fallback={null}>
          <Notificacoes />
        </Suspense>
        <MenuUsuario />
      </div>

      <div className="order-3 w-full md:order-1 md:w-auto">
        <Saudacao />
      </div>

      <div className="order-4 w-full md:order-2 md:w-80">
        <CampoBusca destinos={destinos} />
      </div>
    </header>
  );
}
