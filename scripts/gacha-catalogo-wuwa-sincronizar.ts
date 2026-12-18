// Atualiza o catálogo do Wuthering Waves (Ressonantes, armas e ícones). A lógica fica
// em src/lib/sincronizar-catalogo-gacha.ts, a mesma usada pela página /admin.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-wuwa-sincronizar.ts
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-wuwa-sincronizar.ts --refazer
import { prisma } from "../src/lib/prisma";
import { sincronizarCatalogoWuwa } from "../src/lib/sincronizar-catalogo-gacha";

async function main() {
  const resultado = await sincronizarCatalogoWuwa(
    process.argv.includes("--refazer"),
  );
  console.log(`Itens novos inseridos: ${resultado.novos}`);
  console.log(`Itens atualizados: ${resultado.atualizados}`);
  console.log(`Sem imagem: ${resultado.semIcone.length}`);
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
