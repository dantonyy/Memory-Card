// Escolhas do administrador que valem para o site inteiro. São poucas, então usam a
// mesma tabela chave/valor da sincronização (sync_state), sem migration.
import { gravarEstado, lerEstado } from "./sync-state";

const CHAVE_NUMEROS = "site.numeros_na_inicial";

// Sem nada gravado, os números aparecem
export async function numerosVisiveisNaInicial(): Promise<boolean> {
  return (await lerEstado(CHAVE_NUMEROS)) !== "nao";
}

export async function gravarNumerosNaInicial(visivel: boolean) {
  await gravarEstado(CHAVE_NUMEROS, visivel ? "sim" : "nao");
}
