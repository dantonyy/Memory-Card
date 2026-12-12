// Teste local: calcula os números do site e grava a foto de hoje (site_stat_daily).
// Uso: pnpm exec tsx --env-file=.env scripts/estatisticas-do-site-testar.ts
// (imprime só totais; nenhum dado de pessoa)

import { registrarFotoDoDia } from "../src/lib/estatisticas-do-site";
import { prisma } from "../src/lib/prisma";

async function principal() {
  const { dia, numeros } = await registrarFotoDoDia();
  console.log(`Foto de ${dia} gravada:`);
  console.table(numeros);
  await prisma.$disconnect();
}

principal().catch(async (erro) => {
  console.error(erro);
  await prisma.$disconnect();
  process.exit(1);
});
