// Importa os jogos aguardados: sem data, a lançar ou lançados há pouco.
//
//   pnpm tsx scripts/igdb-importar-esperados.ts              (só conta, não grava)
//   pnpm tsx scripts/igdb-importar-esperados.ts --importar   (grava no banco)
import "dotenv/config";
import { consultarIgdb } from "../src/lib/igdb";
import { MIN_EXPECTATIVA, TIPOS_DE_JOGO } from "../src/lib/igdb-config";
import { buscarPaginaDeJogos, buscarTempos } from "../src/lib/importar-jogo";
import { prisma } from "../src/lib/prisma";
import { salvarLoteDeJogos } from "../src/lib/salvar-lote-de-jogos";

const TAMANHO_DA_PAGINA = 500;
const DIAS_PARA_TRAS = 90;

const importar = process.argv.includes("--importar");
const desde = Math.floor(Date.now() / 1000) - DIAS_PARA_TRAS * 24 * 60 * 60;

function filtro(minimo: number) {
  return `game_type = (${TIPOS_DE_JOGO.join(", ")}) & hypes >= ${minimo} & (first_release_date = null | first_release_date > ${desde})`;
}

async function contar() {
  for (const minimo of [1, MIN_EXPECTATIVA, 20]) {
    const { count } = await consultarIgdb<{ count: number }>(
      "games/count",
      `where ${filtro(minimo)};`,
    );
    console.log(`Expectativa mínima ${minimo}: ${count} jogos`);
  }

  const exemplos = await consultarIgdb<
    {
      name: string;
      hypes?: number;
      game_type?: number;
      first_release_date?: number;
    }[]
  >(
    "games",
    `fields name, hypes, game_type, first_release_date;
     where name ~ *"silver palace"*;`,
  );

  console.log("\nSilver Palace no IGDB:");
  for (const jogo of exemplos) {
    const data = jogo.first_release_date
      ? new Date(jogo.first_release_date * 1000).toISOString().slice(0, 10)
      : "sem data";
    console.log(
      `- ${jogo.name} | expectativa: ${jogo.hypes ?? 0} | tipo: ${jogo.game_type} | ${data}`,
    );
  }
}

async function importarTudo() {
  let ultimoId = 0;
  let lidos = 0;
  let gravados = 0;
  let falhas = 0;

  for (;;) {
    const pagina = await buscarPaginaDeJogos(
      filtro(MIN_EXPECTATIVA),
      ultimoId,
      TAMANHO_DA_PAGINA,
    );
    if (pagina.length === 0) break;

    const tempos = await buscarTempos(pagina.map((jogo) => jogo.id));
    const resultado = await salvarLoteDeJogos(pagina, tempos);

    lidos += pagina.length;
    gravados += resultado.alterados;
    falhas += resultado.falhas;
    ultimoId = pagina[pagina.length - 1].id;
    console.log(`Lidos: ${lidos} | gravados: ${gravados} | falhas: ${falhas}`);
  }

  console.log("Concluído.");
}

async function main() {
  if (importar) {
    await importarTudo();
  } else {
    await contar();
  }
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
