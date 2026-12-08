// Importa o JSON do paimon.moe para a conta de Genshin do banco.
// Por padrão é SIMULAÇÃO (não grava nada). Para gravar, passe --gravar.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/paimon-importar.ts
//   pnpm exec tsx --env-file=.env scripts/paimon-importar.ts "C:\caminho\arquivo.json"
//   pnpm exec tsx --env-file=.env scripts/paimon-importar.ts --gravar
import { readFileSync, statSync } from "node:fs";
import { chaveDoNome } from "../src/lib/gacha-regras";
import { itemIdPeloNome } from "../src/lib/hoyo-historico";
import { importarArquivoPaimon } from "../src/lib/importacao-paimon";
import { prisma } from "../src/lib/prisma";

const CAMINHO_PADRAO = `${process.env.USERPROFILE}\\Downloads\\paimon-moe-local-data.json`;
const LIMITE_DE_BYTES = 5 * 1024 * 1024;

async function main() {
  const gravar = process.argv.includes("--gravar");
  const caminho =
    process.argv.slice(2).find((a) => !a.startsWith("--")) ?? CAMINHO_PADRAO;

  if (statSync(caminho).size > LIMITE_DE_BYTES) {
    throw new Error("Arquivo grande demais");
  }
  const texto = readFileSync(caminho, "utf8");

  const conta = await prisma.gachaAccount.findFirst({
    where: { game: "GENSHIN" },
    orderBy: [
      { historyImportedAt: { sort: "desc", nulls: "last" } },
      { createdAt: "asc" },
    ],
    select: { id: true, userId: true },
  });
  if (!conta) throw new Error("Nenhuma conta de Genshin no banco");

  // Conferência: o itemId gerado pelo catálogo é o mesmo que a API já gravou?
  const catalogo = new Map(
    (
      await prisma.gachaItem.findMany({
        where: { game: "GENSHIN" },
        select: { nameKey: true, name: true },
      })
    ).map((i) => [i.nameKey, i.name]),
  );
  const noBanco = await prisma.gachaPull.findMany({
    where: { accountId: conta.id },
    select: { name: true, itemId: true },
  });
  let diferentes = 0;
  for (const p of noBanco) {
    const nome = catalogo.get(chaveDoNome(p.name ?? ""));
    if (nome && itemIdPeloNome(nome) !== p.itemId) diferentes += 1;
  }
  console.log(
    `Conferência de itemId (catálogo x API): ${diferentes} diferentes em ${noBanco.length} desejos no banco`,
  );

  console.log(gravar ? "\nGRAVANDO..." : "\nSIMULAÇÃO (nada será gravado)");
  const resultado = await importarArquivoPaimon({
    userId: conta.userId,
    accountId: conta.id,
    texto,
    simular: !gravar,
  });

  if (!resultado.ok) {
    console.log(
      `RECUSADO: ${resultado.erro}${resultado.detalhe ? ` (${resultado.detalhe})` : ""}`,
    );
  } else {
    console.log(`Lidos no arquivo: ${resultado.lidos}`);
    console.log(
      `Fuso usado: UTC${resultado.deslocamento >= 0 ? "+" : ""}${resultado.deslocamento}`,
    );
    console.log(`Já cobertos pela API (ignorados): ${resultado.jaCobertos}`);
    console.log(`${gravar ? "Gravados" : "A gravar"}: ${resultado.novos}`);
    for (const b of resultado.porBanner) {
      console.log(`  Banner ${b.banner}: ${b.novos}`);
    }
    console.log(`Mais antigo: ${resultado.maisAntigo?.toISOString() ?? "-"}`);
    console.log(
      `Mais novo dos importados: ${resultado.maisNovo?.toISOString() ?? "-"}`,
    );
  }

  await prisma.$disconnect();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
