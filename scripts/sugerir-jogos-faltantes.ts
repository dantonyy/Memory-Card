// Lista jogos do IGDB que NÃO estão no banco local, para testar a busca sob demanda.
//   pnpm tsx scripts/sugerir-jogos-faltantes.ts
import "dotenv/config";
import { consultarIgdb } from "../src/lib/igdb";
import { TIPOS_DE_JOGO } from "../src/lib/igdb-config";
import { prisma } from "../src/lib/prisma";

async function main() {
  const jogos = await consultarIgdb<{ id: number; name: string }[]>(
    "games",
    `fields name;
     where game_type = (${TIPOS_DE_JOGO.join(", ")}) & cover != null
       & total_rating_count = null & hypes = null
       & first_release_date != null;
     sort id desc;
     limit 40;`,
  );

  const locais = await prisma.game.findMany({
    where: { igdbId: { in: jogos.map((j) => j.id) } },
    select: { igdbId: true },
  });
  const jaTemos = new Set(locais.map((j) => j.igdbId));

  const faltantes = jogos.filter((j) => !jaTemos.has(j.id)).slice(0, 5);
  console.log("Jogos que não estão no seu catálogo (busque um deles):");
  for (const j of faltantes) console.log(`- ${j.name}`);
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
