// Testa o consultarEnka com um UID: imprime só o que seria guardado no banco.
// Não grava nada.
//
// Uso: pnpm exec tsx scripts/enka-testar.ts <GENSHIN|HSR|ZZZ> <UID>

import { consultarEnka } from "../src/lib/enka";
import { ehJogoEnka, lerJogoGacha } from "../src/lib/gacha";

async function principal() {
  const [jogoTexto, uid] = process.argv.slice(2);
  const jogo = jogoTexto ? lerJogoGacha(jogoTexto.toUpperCase()) : undefined;

  if (!jogo || !ehJogoEnka(jogo) || !uid) {
    console.log(
      "Uso: pnpm exec tsx scripts/enka-testar.ts <GENSHIN|HSR|ZZZ> <UID>",
    );
    process.exit(1);
  }

  const resultado = await consultarEnka(jogo, uid);
  console.log(JSON.stringify(resultado, null, 2));
}

principal().catch((erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
