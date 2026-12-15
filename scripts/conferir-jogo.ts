// Confere um jogo no banco local e no IGDB, sem gravar nada.
//   pnpm tsx scripts/conferir-jogo.ts silver
import "dotenv/config";
import { consultarIgdb } from "../src/lib/igdb";
import { prisma } from "../src/lib/prisma";

const termo = (process.argv[2] ?? "").replaceAll('"', "").trim();

async function main() {
  if (!termo) throw new Error("Uso: pnpm tsx scripts/conferir-jogo.ts nome");

  const locais = await prisma.game.findMany({
    where: { title: { contains: termo, mode: "insensitive" } },
    select: { id: true, igdbId: true, title: true, slug: true, coverImageId: true, releasedAt: true },
    take: 10,
  });
  console.log(`\nNo banco local (${locais.length}):`);
  for (const j of locais) {
    console.log(`- ${j.title} | igdb ${j.igdbId} | capa: ${j.coverImageId ? "sim" : "NÃO"} | ${j.releasedAt?.toISOString().slice(0, 10) ?? "sem data"}`);
  }

  const remotos = await consultarIgdb<
    { id: number; name: string; game_type?: number; hypes?: number; total_rating_count?: number; first_release_date?: number; cover?: { image_id: string } }[]
  >(
    "games",
    `fields name, game_type, hypes, total_rating_count, first_release_date, cover.image_id;
     where name ~ *"${termo}"*; limit 10;`,
  );
  console.log(`\nNo IGDB (${remotos.length}):`);
  for (const j of remotos) {
    console.log(`- ${j.name} | igdb ${j.id} | tipo ${j.game_type} | expectativa ${j.hypes ?? 0} | avaliações ${j.total_rating_count ?? 0} | capa: ${j.cover ? "sim" : "NÃO"} | ${j.first_release_date ? new Date(j.first_release_date * 1000).toISOString().slice(0, 10) : "sem data"}`);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
