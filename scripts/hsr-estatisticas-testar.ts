// Teste local: calcula as estatísticas do Honkai: Star Rail de uma conta do banco.
// Uso: pnpm exec tsx --env-file=.env scripts/hsr-estatisticas-testar.ts
// (sem número, usa a primeira conta de HSR; nenhuma chave nem UID é impresso)

import { buscarItensPadrao } from "../src/lib/gacha-catalogo";
import { calcularEstatisticas } from "../src/lib/gacha-estatisticas";
import { prisma } from "../src/lib/prisma";

const NOME_DO_BANNER: Record<string, string> = {
  "1": "Padrão",
  "2": "Iniciante",
  "11": "Personagem",
  "12": "Cone de luz",
};

function porcento(parte: number, total: number) {
  return total === 0 ? "0%" : `${((parte / total) * 100).toFixed(2)}%`;
}

function numero(valor: number | null) {
  return valor === null ? "-" : valor.toFixed(1);
}

async function principal() {
  const argumento = process.argv[2];
  const conta =
    argumento !== undefined
      ? { id: Number(argumento) }
      : await prisma.gachaAccount.findFirst({
          where: { game: "HSR" },
          orderBy: { id: "asc" },
          select: { id: true },
        });
  if (!conta) {
    console.log("Não achei nenhuma conta de HSR no banco.");
    await prisma.$disconnect();
    return;
  }
  const contaId = conta.id;
  const [pulls, itensPadrao] = await Promise.all([
    prisma.gachaPull.findMany({
      where: { accountId: contaId },
      select: {
        recordId: true,
        bannerType: true,
        itemId: true,
        name: true,
        itemType: true,
        rarity: true,
        pulledAt: true,
      },
    }),
    buscarItensPadrao("HSR"),
  ]);
  await prisma.$disconnect();

  console.log(`Itens padrão no catálogo: ${itensPadrao.length}`);
  if (pulls.length === 0) {
    console.log("Essa conta não tem pulls.");
    return;
  }

  const e = calcularEstatisticas("HSR", pulls, itensPadrao);
  console.log(`Total de desejos: ${e.total}`);

  for (const b of e.porBanner) {
    console.log(
      `\n=== Banner ${b.bannerType} (${NOME_DO_BANNER[b.bannerType] ?? "?"}) ===`,
    );
    console.log(
      `Desejos: ${b.total} | 3★ ${b.tres} (${porcento(b.tres, b.total)}) | 4★ ${b.quatro} (${porcento(b.quatro, b.total)}) | 5★ ${b.cinco} (${porcento(b.cinco, b.total)})`,
    );
    console.log(
      `Pity atual: 5★ ${b.pityAtualCinco}/${b.pityMaximoCinco ?? "?"} | 4★ ${b.pityAtualQuatro}/10`,
    );
    if (b.garantidoAgora !== null || b.chanceDoDestaqueAgora !== null) {
      const estado =
        b.garantidoAgora === null
          ? "desconhecido"
          : b.garantidoAgora
            ? "SIM (garantido)"
            : "não (50/50)";
      const chance =
        b.chanceDoDestaqueAgora === null
          ? "-"
          : `${(b.chanceDoDestaqueAgora * 100).toFixed(0)}%`;
      console.log(
        `Garantido agora: ${estado} | chance de vir o destaque: ${chance}`,
      );
      console.log(
        `50/50: ganhos ${b.ganhos5050} | perdidos ${b.perdidos5050} | garantidos ${b.garantidos} | indeterminados ${b.indeterminados} | inconsistências ${b.inconsistencias}`,
      );
    }
    console.log(
      `Média de desejos por 5★: ${numero(b.mediaPorCinco)} | por 4★: ${numero(b.mediaPorQuatro)}`,
    );
    for (const c of b.cincoEstrelas) {
      console.log(
        `  ${c.pulledAt.toISOString().slice(0, 10)}  ${c.nome ?? c.itemId}  (pity ${c.pity}, ${c.resultado})`,
      );
    }
  }

  console.log("\n=== Coleção (4★ e 5★ com cópias extras) ===");
  for (const item of e.colecao.filter((i) => i.extras > 0).slice(0, 10)) {
    const rotulo = item.tipoDoItem === "Character" ? "C" : "R";
    console.log(
      `  ${item.nome ?? item.itemId}: ${item.copias} cópias (${rotulo}${item.extras}) ${item.rarity}★`,
    );
  }
  const armas = e.colecao.filter((i) => i.tipoDoItem === "Light Cone").length;
  const personagens = e.colecao.filter(
    (i) => i.tipoDoItem === "Character",
  ).length;
  console.log(
    `Personagens diferentes (4★ e 5★): ${personagens} | cones de luz diferentes (4★ e 5★): ${armas}`,
  );

  console.log("\n=== Últimos 5★ (do mais novo) ===");
  for (const c of e.ultimosCinco.slice(0, 5)) {
    console.log(
      `  ${c.pulledAt.toISOString().slice(0, 10)}  ${c.nome ?? c.itemId}  banner ${c.bannerType}, pity ${c.pity}`,
    );
  }
}

principal();
