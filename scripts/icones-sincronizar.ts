// Preenche (ou atualiza) os ícones do fórum de todos os jogos que estão em alguma biblioteca.
// Uso: pnpm exec tsx --env-file=.env scripts/icones-sincronizar.ts [--refazer]
import { sincronizarIconesDeTodos } from "../src/lib/icones-de-jogos";

async function main() {
  const refazer = process.argv.includes("--refazer");
  const resultado = await sincronizarIconesDeTodos(refazer);
  for (const [slug, r] of Object.entries(resultado)) {
    console.log(
      `${slug}: ${r ? `${r.novos} novos, ${r.atualizados} atualizados` : "sem provedor"}`,
    );
  }
  if (Object.keys(resultado).length === 0) {
    console.log("Nenhum jogo com provedor na biblioteca.");
  }
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
