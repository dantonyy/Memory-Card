// TESTE SÓ DE LEITURA: baixa os banners do paimon.moe e confere quantos itens deles
// já existem no nosso catálogo do Genshin. Não grava nada no banco.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/paimon-banners-testar.ts
import JSON5 from "json5";
import { prisma } from "../src/lib/prisma";

const FONTE =
  "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/src/data/banners.js";

type BannerPaimon = {
  name: string;
  start: string;
  end: string;
  featured?: string[];
  featuredRare?: string[];
  version?: string;
};

async function main() {
  const resposta = await fetch(FONTE);
  if (!resposta.ok) throw new Error(`Fonte respondeu ${resposta.status}`);
  const texto = await resposta.text();

  // O arquivo é JavaScript: tiramos "export const banners =" e lemos só o objeto,
  // sem executar nada do código deles.
  const inicio = texto.indexOf("=", texto.indexOf("export const banners"));
  const corpo = texto.slice(inicio + 1).trim().replace(/;\s*$/, "");
  const dados = JSON5.parse(corpo) as Record<string, BannerPaimon[]>;

  const grupos = Object.keys(dados);
  console.log(`Grupos: ${grupos.map((g) => `${g}=${dados[g].length}`).join(", ")}`);

  const apelidos = new Set<string>();
  for (const g of ["characters", "weapons", "chronicled"]) {
    for (const b of dados[g] ?? []) {
      for (const a of [...(b.featured ?? []), ...(b.featuredRare ?? [])]) apelidos.add(a);
    }
  }

  const itens = await prisma.gachaItem.findMany({
    where: { game: "GENSHIN" },
    select: { nameKey: true },
  });
  const chaves = new Set(itens.map((i) => i.nameKey));
  console.log(`Itens do Genshin no nosso catálogo: ${itens.length}`);

  // "lions_roar" vira "lionsroar", igual ao nosso nameKey
  const faltam = [...apelidos].filter((a) => !chaves.has(a.replace(/_/g, "").toLowerCase()));
  console.log(`Apelidos distintos no paimon.moe: ${apelidos.size}`);
  console.log(`Encontrados no nosso catálogo: ${apelidos.size - faltam.length}`);
  console.log(`Sem correspondência: ${faltam.length}`);
  if (faltam.length > 0) console.log(`  ${faltam.slice(0, 60).join(", ")}`);

  await prisma.$disconnect();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
