// Lista os jogos marcados como "Jogando" na biblioteca de alguém, do mais jogado ao menos.
// Só lê o banco: não altera nada. Serve para decidir de quais jogos buscar ícones.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/jogos-jogando.ts
import { prisma } from "../src/lib/prisma";

async function main() {
  const entradas = await prisma.libraryEntry.groupBy({
    by: ["gameId"],
    where: { status: "PLAYING" },
    _count: { _all: true },
  });

  const jogos = await prisma.game.findMany({
    where: { id: { in: entradas.map((e) => e.gameId) } },
    select: { id: true, title: true, slug: true },
  });
  const porId = new Map(jogos.map((jogo) => [jogo.id, jogo]));

  const linhas = entradas
    .map((e) => ({ jogo: porId.get(e.gameId), pessoas: e._count._all }))
    .filter((l) => l.jogo !== undefined)
    .sort((a, b) => b.pessoas - a.pessoas);

  console.log(`Jogos marcados como Jogando: ${linhas.length}`);
  for (const { jogo, pessoas } of linhas) {
    console.log(`${pessoas}\t${jogo!.title}\t(${jogo!.slug})`);
  }
  await prisma.$disconnect();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
