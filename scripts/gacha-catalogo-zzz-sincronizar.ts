// Atualiza o catálogo do Zenless Zone Zero (agentes, W-Engines e ícones). A lógica fica
// em src/lib/sincronizar-catalogo-gacha.ts, a mesma usada pela página /admin.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-zzz-sincronizar.ts
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-zzz-sincronizar.ts --refazer
import { prisma } from "../src/lib/prisma";
import { sincronizarCatalogoZzz } from "../src/lib/sincronizar-catalogo-gacha";

async function main() {
  const resultado = await sincronizarCatalogoZzz(process.argv.includes("--refazer"));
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
