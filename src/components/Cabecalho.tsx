import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { destinosDaBusca } from "@/lib/destinos-da-busca";
import { CampoBusca } from "./CampoBusca";
import { Logo, NomeDaMarca } from "./Logo";
import { MenuUsuario } from "./MenuUsuario";
import { Notificacoes } from "./Notificacoes";

// Topo da página. Celular: logo + sino e perfil em cima, busca embaixo.
// Computador: logo à esquerda; busca e sino no canto direito. Os links de
// navegação e o perfil ficam na BarraLateral.
export async function Cabecalho() {
  const destinos = await destinosDaBusca();

  return (
    <header className="flex flex-wrap items-center gap-3 px-4 py-3 md:flex-nowrap md:gap-4 md:px-6">
      {/* Logo: leva ao Início */}
      <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2">
        <Logo tamanho={30} />
        <NomeDaMarca className="sr-only text-xl sm:not-sr-only" />
      </Link>

      <div className="order-last w-full md:order-none md:ml-auto md:w-80 lg:w-96">
        <CampoBusca destinos={destinos} />
      </div>

      <div className="ml-auto flex items-center gap-4 md:ml-0">
        {/* O sino lê o endereço da página (usePathname): no build de produção isso
            precisa ficar dentro de <Suspense> */}
        <Suspense fallback={null}>
          <Notificacoes />
        </Suspense>
        {/* No computador o perfil está na barra lateral */}
        <div className="md:hidden">
          <MenuUsuario />
        </div>
      </div>
    </header>
  );
}
