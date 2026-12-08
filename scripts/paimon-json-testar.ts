// Teste de leitura do JSON de dados locais do paimon.moe (não grava nada no banco).
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/paimon-json-testar.ts
//   pnpm exec tsx --env-file=.env scripts/paimon-json-testar.ts "C:\caminho\arquivo.json" account2
import { readFileSync, statSync } from "node:fs";
import { chaveDoNome } from "../src/lib/gacha-regras";
import { prisma } from "../src/lib/prisma";

const CAMINHO_PADRAO = `${process.env.USERPROFILE}\\Downloads\\paimon-moe-local-data.json`;
const LIMITE_DE_BYTES = 5 * 1024 * 1024;

// Trecho do nome da chave do paimon -> código de banner que usamos no banco
function codigoDoBanner(trecho: string): string | null {
  if (trecho.includes("character")) return "301";
  if (trecho.includes("weapon")) return "302";
  if (trecho.includes("standard")) return "200";
  if (trecho.includes("beginner")) return "100";
  if (trecho.includes("chronicle")) return "500";
  return null;
}

// "2021-03-08 09:38:53" -> ms, tratando o relógio como se fosse UTC
function relogioEmMs(valor: unknown): number | null {
  if (typeof valor !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(
    valor.trim(),
  );
  if (!m) return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

type Registro = { slug: string; nameKey: string; relogio: number };

function lerRegistros(valor: unknown): {
  registros: Registro[];
  ignorados: number;
} {
  const pulls = (valor as { pulls?: unknown } | null)?.pulls;
  const registros: Registro[] = [];
  let ignorados = 0;
  if (!Array.isArray(pulls)) return { registros, ignorados };
  for (const bruto of pulls) {
    const p = (bruto ?? {}) as Record<string, unknown>;
    const slug = typeof p.id === "string" ? p.id : "";
    const relogio = relogioEmMs(p.time);
    if (!slug || relogio === null) {
      ignorados += 1;
      continue;
    }
    registros.push({
      slug,
      nameKey: chaveDoNome(slug.replace(/_/g, " ")),
      relogio,
    });
  }
  return { registros, ignorados };
}

function sinal(horas: number): string {
  return horas >= 0 ? `+${horas}` : `${horas}`;
}

function mostrarData(ms: number): string {
  return new Date(ms).toISOString().replace("T", " ").slice(0, 19);
}

async function main() {
  const caminho = process.argv[2] ?? CAMINHO_PADRAO;
  const prefixoEscolhido = process.argv[3] ?? "";

  const tamanho = statSync(caminho).size;
  if (tamanho > LIMITE_DE_BYTES) {
    throw new Error(`Arquivo grande demais (${tamanho} bytes)`);
  }
  const arquivo = JSON.parse(readFileSync(caminho, "utf8")) as Record<
    string,
    unknown
  >;

  // 1) Quais contas e banners existem no arquivo
  const grupos = new Map<string, Map<string, Registro[]>>();
  const chavesDesconhecidas: string[] = [];
  for (const [chave, valor] of Object.entries(arquivo)) {
    const m = /^(?:(account\d+)-)?wish-counter-(.+)$/.exec(chave);
    if (!m) continue;
    const prefixo = m[1] ?? "";
    const codigo = codigoDoBanner(m[2]);
    if (!codigo) {
      chavesDesconhecidas.push(chave);
      continue;
    }
    const { registros } = lerRegistros(valor);
    const doGrupo = grupos.get(prefixo) ?? new Map<string, Registro[]>();
    doGrupo.set(codigo, [...(doGrupo.get(codigo) ?? []), ...registros]);
    grupos.set(prefixo, doGrupo);
  }
  console.log("Contas no arquivo (prefixo vazio = principal):");
  for (const [prefixo, banners] of grupos) {
    const total = [...banners.values()].reduce((s, l) => s + l.length, 0);
    console.log(
      `  "${prefixo}": ${total} desejos em ${banners.size} banner(s)`,
    );
  }
  if (chavesDesconhecidas.length > 0) {
    console.log(
      "Chaves de banner não reconhecidas:",
      chavesDesconhecidas.join(", "),
    );
  }
  console.log(
    `Campo "server" do arquivo: ${JSON.stringify(arquivo["server"])}`,
  );

  const banners = grupos.get(prefixoEscolhido);
  if (!banners)
    throw new Error(`Não há a conta "${prefixoEscolhido}" no arquivo`);
  console.log(`\nAnalisando a conta "${prefixoEscolhido}"`);

  // 2) Catálogo: nome, tipo e raridade de cada item
  const catalogo = await prisma.gachaItem.findMany({
    where: { game: "GENSHIN" },
    select: { nameKey: true, name: true, itemType: true, rarity: true },
  });
  const porChave = new Map(catalogo.map((i) => [i.nameKey, i]));

  const semCatalogo = new Map<string, number>();
  const raridades = new Map<number, number>();
  for (const [codigo, registros] of banners) {
    let achados = 0;
    for (const r of registros) {
      const item = porChave.get(r.nameKey);
      if (!item) {
        semCatalogo.set(r.slug, (semCatalogo.get(r.slug) ?? 0) + 1);
        continue;
      }
      achados += 1;
      raridades.set(item.rarity, (raridades.get(item.rarity) ?? 0) + 1);
    }
    const horas = registros.map((r) => r.relogio);
    console.log(
      `  Banner ${codigo}: ${registros.length} desejos, ${achados} com item no catálogo` +
        (horas.length > 0
          ? ` | de ${mostrarData(Math.min(...horas))} a ${mostrarData(Math.max(...horas))}`
          : ""),
    );
  }
  console.log(
    `  raridades (pelo catálogo): ${[...raridades.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([r, n]) => `${r}★=${n}`)
      .join(", ")}`,
  );
  console.log(`  Códigos sem item no catálogo: ${semCatalogo.size}`);
  if (semCatalogo.size > 0) {
    console.log(
      "  " +
        [...semCatalogo.entries()]
          .slice(0, 30)
          .map(([slug, n]) => `${slug} (${n})`)
          .join(", "),
    );
  }

  // 3) O que já está no banco (importado pela API)
  const conta = await prisma.gachaAccount.findFirst({
    where: { game: "GENSHIN" },
    orderBy: [
      { historyImportedAt: { sort: "desc", nulls: "last" } },
      { createdAt: "asc" },
    ],
    select: { id: true, region: true },
  });
  if (!conta) throw new Error("Nenhuma conta de Genshin no banco");
  console.log(`\nRegião da conta no banco: ${JSON.stringify(conta.region)}`);

  const noBanco = await prisma.gachaPull.findMany({
    where: { accountId: conta.id },
    select: { bannerType: true, name: true, rarity: true, pulledAt: true },
  });
  console.log(`Desejos já no banco: ${noBanco.length}`);

  // Confere a raridade do catálogo contra a que a API informou
  let divergentes = 0;
  let semItem = 0;
  for (const p of noBanco) {
    const item = porChave.get(chaveDoNome(p.name ?? ""));
    if (!item) semItem += 1;
    else if (item.rarity !== p.rarity) divergentes += 1;
  }
  console.log(
    `Raridade do catálogo x API: ${divergentes} divergentes, ${semItem} sem item no catálogo`,
  );

  // 4) Qual deslocamento de fuso faz o arquivo bater com o banco?
  const todos = [...banners.values()].flat();
  const chavesDoBanco = noBanco.map(
    (p) =>
      `${chaveDoNome(p.name ?? "")}|${Math.floor(p.pulledAt.getTime() / 1000)}`,
  );
  const pontuacao: { horas: number; acertos: number }[] = [];
  for (let horas = -12; horas <= 14; horas += 1) {
    const chaves = new Set(
      todos.map(
        (r) =>
          `${r.nameKey}|${Math.floor((r.relogio - horas * 3_600_000) / 1000)}`,
      ),
    );
    pontuacao.push({
      horas,
      acertos: chavesDoBanco.filter((k) => chaves.has(k)).length,
    });
  }
  pontuacao.sort((a, b) => b.acertos - a.acertos);
  console.log(
    "\nFuso do relógio do arquivo (UTC+X) que melhor bate com o banco:",
  );
  for (const p of pontuacao.slice(0, 3)) {
    console.log(
      `  UTC${sinal(p.horas)}: ${p.acertos} de ${noBanco.length} batem`,
    );
  }
  const melhor = pontuacao[0];

  // 5) O que seria importado: só o que for mais antigo que o primeiro do banco
  console.log(`\nCom UTC${sinal(melhor.horas)}, o que seria importado:`);
  let totalNovos = 0;
  for (const [codigo, registros] of banners) {
    const codigos = codigo === "301" ? ["301", "400"] : [codigo];
    const doBanner = noBanco.filter((p) => codigos.includes(p.bannerType));
    const maisAntigo =
      doBanner.length > 0
        ? Math.min(...doBanner.map((p) => p.pulledAt.getTime()))
        : Number.POSITIVE_INFINITY;
    const aImportar = registros.filter(
      (r) =>
        porChave.has(r.nameKey) &&
        r.relogio - melhor.horas * 3_600_000 < maisAntigo,
    );
    totalNovos += aImportar.length;
    console.log(
      `  Banner ${codigo}: ${aImportar.length} de ${registros.length}`,
    );
  }
  console.log(`  Total a importar: ${totalNovos}`);

  await prisma.$disconnect();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
