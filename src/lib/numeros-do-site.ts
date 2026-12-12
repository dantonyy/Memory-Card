import { cacheLife } from "next/cache";
import { calcularNumerosDoSite } from "@/lib/estatisticas-do-site";

// Os números do site para a tela inicial, guardados em cache por alguns minutos:
// assim a página não refaz as 14 contagens no banco a cada visita.
export async function obterNumerosDoSite() {
  "use cache";
  cacheLife("minutes");
  return calcularNumerosDoSite();
}
