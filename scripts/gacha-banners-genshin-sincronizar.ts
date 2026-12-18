// Atualiza os banners do Genshin (datas, destaques e itens novos) a partir do paimon.moe.
// A lógica fica em src/lib/sincronizar-banners-genshin.ts, a mesma usada pela /admin.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/gacha-banners-genshin-sincronizar.ts
import { prisma } from "../src/lib/prisma";
import { sincronizarBannersGenshin } from "../src/lib/sincronizar-banners-genshin";

async function main() {
  const r = await sincronizarBannersGenshin();
  console.log(`Banners novos: ${r.novos}`);
  console.log(`Banners corrigidos: ${r.atualizados}`);
  console.log(`Itens novos no catálogo: ${r.itensNovos}`);
  await prisma.$disconnect();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
