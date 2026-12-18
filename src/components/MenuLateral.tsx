import { destinosDaBusca } from "@/lib/destinos-da-busca";
import { BarraLateral } from "./BarraLateral";

// Prepara os textos da busca (no servidor) e entrega à barra lateral (no navegador)
export async function MenuLateral() {
  const destinos = await destinosDaBusca();
  return <BarraLateral destinos={destinos} />;
}
