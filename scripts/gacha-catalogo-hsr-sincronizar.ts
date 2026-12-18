// Atualiza o catálogo do Honkai: Star Rail (itens, ícones e banners). A lógica fica em
// src/lib/sincronizar-catalogo-gacha.ts, a mesma usada pela página /admin.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-hsr-sincronizar.ts
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-hsr-sincronizar.ts --refazer
import { prisma } from "../src/lib/prisma";
import { sincronizarBannersHsr } from "../src/lib/sincronizar-banners-hsr";
import { sincronizarCatalogoHsr } from "../src/lib/sincronizar-catalogo-gacha";

async function main() {
  // Os banners vêm antes: o catálogo também traz os itens que aparecem neles
  const banners = await sincronizarBannersHsr();
  console.log(`Banners novos: ${banners.novos}`);
  console.log(`Banners corrigidos: ${banners.atualizados}`);
  const resultado = await sincronizarCatalogoHsr(process.argv.includes("--refazer"));
  console.log(`Itens novos inseridos: ${resultado.novos}`);
  console.log(`Itens atualizados: ${resultado.atualizados}`);
  console.log(`Sem imagem na Enka: ${resultado.semIcone.length}`);
  if (resultado.semIcone.length > 0) {
    console.log(`  ${resultado.semIcone.join(", ")}`);
  }
  await prisma.$disconnect();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
