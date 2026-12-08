// Teste de leitura do .xlsx exportado pelo paimon.moe (não grava nada no banco).
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/paimon-xlsx-testar.ts
//   pnpm exec tsx --env-file=.env scripts/paimon-xlsx-testar.ts "C:\caminho\arquivo.xlsx"
import { chaveDoNome } from "../src/lib/gacha-regras";
import { prisma } from "../src/lib/prisma";

const CAMINHO_PADRAO = `${process.env.USERPROFILE}\\Downloads\\paimonmoe_wish_history.xlsx`;

// Aba da planilha -> códigos de banner que usamos no banco
const ABAS: Record<string, string[]> = {
  "Character Event": ["301", "400"],
  "Weapon Event": ["302"],
  Standard: ["200"],
  "Beginners' Wish": ["100"],
  "Chronicled Wish": ["500"],
};

type Aba = { sheet: string; data: unknown[][] };
type LinhaDoArquivo = {
  tipo: string;
  nome: string;
  // Hora "de relógio" (como está escrita), em ms, tratada como se fosse UTC
  relogio: number;
  raridade: number;
};

// Lê a hora da célula: texto "AAAA-MM-DD HH:MM:SS" ou objeto Date
function relogioEmMs(valor: unknown): number | null {
  if (valor instanceof Date) return valor.getTime();
  if (typeof valor === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(
      valor.trim(),
    );
    if (!m) return null;
    return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  }
  return null;
}

function lerAba(dados: unknown[][]): {
  linhas: LinhaDoArquivo[];
  invalidas: number;
} {
  const cabecalho = (dados[0] ?? []).map((c) => String(c ?? "").trim());
  const iTipo = cabecalho.indexOf("Type");
  const iNome = cabecalho.indexOf("Name");
  const iHora = cabecalho.indexOf("Time");
  const iRar = cabecalho.findIndex((c) => c.includes("⭐"));
  if ([iTipo, iNome, iHora, iRar].some((i) => i < 0)) {
    throw new Error(`Cabeçalho inesperado: ${cabecalho.join(" | ")}`);
  }

  const linhas: LinhaDoArquivo[] = [];
  let invalidas = 0;
  for (const linha of dados.slice(1)) {
    const relogio = relogioEmMs(linha[iHora]);
    const raridade = Number(linha[iRar]);
    const nome = String(linha[iNome] ?? "").trim();
    if (relogio === null || !nome || !Number.isFinite(raridade)) {
      invalidas += 1;
      continue;
    }
    linhas.push({ tipo: String(linha[iTipo] ?? ""), nome, relogio, raridade });
  }
  return { linhas, invalidas };
}

function sinal(horas: number): string {
  return horas >= 0 ? `+${horas}` : `${horas}`;
}

function mostrarData(ms: number): string {
  return new Date(ms).toISOString().replace("T", " ").slice(0, 19);
}

async function main() {
  const caminho = process.argv[2] ?? CAMINHO_PADRAO;

  // 1) Ler a planilha (a biblioteca é nova: conferimos o formato do que volta)
  const modulo = (await import("read-excel-file/node")) as unknown as Record<
    string,
    unknown
  >;
  const lerPlanilha = (modulo.default ?? modulo.readExcelFile) as
    | ((arquivo: string) => Promise<Aba[]>)
    | undefined;
  if (typeof lerPlanilha !== "function") {
    console.log("Exportações do módulo:", Object.keys(modulo));
    throw new Error("Não achei a função de leitura em read-excel-file/node");
  }
  const abas = await lerPlanilha(caminho);
  if (!Array.isArray(abas) || abas.length === 0 || !("data" in abas[0])) {
    console.log("Formato inesperado da leitura:", typeof abas);
    console.log(
      Array.isArray(abas)
        ? Object.keys(abas[0] ?? {})
        : Object.keys(abas ?? {}),
    );
    throw new Error("A leitura não devolveu uma lista de { sheet, data }");
  }
  console.log("Abas encontradas:", abas.map((a) => a.sheet).join(", "));

  const porAba = new Map<string, LinhaDoArquivo[]>();
  for (const aba of abas) {
    if (!(aba.sheet in ABAS)) continue;
    const { linhas, invalidas } = lerAba(aba.data);
    porAba.set(aba.sheet, linhas);
    const exemploDeHora = aba.data[1]?.[2];
    console.log(
      `\n[${aba.sheet}] ${linhas.length} desejos` +
        (invalidas > 0 ? ` (${invalidas} linhas ignoradas)` : ""),
    );
    if (linhas.length > 0) {
      const horas = linhas.map((l) => l.relogio);
      console.log(
        `  de ${mostrarData(Math.min(...horas))} a ${mostrarData(Math.max(...horas))} (relógio do arquivo)`,
      );
      const porRaridade = new Map<number, number>();
      for (const l of linhas) {
        porRaridade.set(l.raridade, (porRaridade.get(l.raridade) ?? 0) + 1);
      }
      console.log(
        `  raridades: ${[...porRaridade.entries()]
          .sort((a, b) => a[0] - b[0])
          .map(([r, n]) => `${r}★=${n}`)
          .join(", ")}`,
      );
      console.log(
        `  tipo da célula de hora: ${exemploDeHora instanceof Date ? "Date" : typeof exemploDeHora}`,
      );
    }
  }

  // 2) Desejos que já estão no banco (importados pela API)
  const conta = await prisma.gachaAccount.findFirst({
    where: { game: "GENSHIN" },
    orderBy: [
      { historyImportedAt: { sort: "desc", nulls: "last" } },
      { createdAt: "asc" },
    ],
    select: { id: true },
  });
  if (!conta) throw new Error("Nenhuma conta de Genshin no banco");

  const noBanco = await prisma.gachaPull.findMany({
    where: { accountId: conta.id },
    select: { bannerType: true, name: true, pulledAt: true },
  });
  console.log(`\nDesejos já no banco (conta ${conta.id}): ${noBanco.length}`);

  const chaveDoBanco = (nome: string, ms: number) =>
    `${chaveDoNome(nome)}|${Math.floor(ms / 1000)}`;
  const chavesDoBanco = noBanco.map((p) =>
    chaveDoBanco(p.name ?? "", p.pulledAt.getTime()),
  );

  // 3) Qual deslocamento de fuso faz o arquivo bater com o banco?
  const todas = [...porAba.values()].flat();
  const pontuacao: { horas: number; acertos: number }[] = [];
  for (let horas = -12; horas <= 14; horas += 1) {
    const chaves = new Set(
      todas.map((l) => chaveDoBanco(l.nome, l.relogio - horas * 3_600_000)),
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
  for (const p of pontuacao.slice(0, 4)) {
    console.log(
      `  UTC${sinal(p.horas)}: ${p.acertos} de ${noBanco.length} batem`,
    );
  }
  const melhor = pontuacao[0];
  const mediaOk = noBanco.length > 0 && melhor.acertos >= noBanco.length * 0.9;
  if (!mediaOk) {
    console.log(
      "  ATENÇÃO: menos de 90% bateram; o fuso pode não ser um número inteiro de horas ou o arquivo não cobre esse período.",
    );
  }

  // 4) O que seria importado: só o que for mais antigo que o primeiro do banco
  console.log(`\nCom UTC${sinal(melhor.horas)}, o que seria importado:`);
  let totalNovos = 0;
  for (const [aba, linhas] of porAba) {
    const codigos = ABAS[aba];
    const doBanner = noBanco.filter((p) =>
      codigos.includes(String(p.bannerType)),
    );
    const maisAntigo =
      doBanner.length > 0
        ? Math.min(...doBanner.map((p) => p.pulledAt.getTime()))
        : Number.POSITIVE_INFINITY;
    const aImportar = linhas.filter(
      (l) => l.relogio - melhor.horas * 3_600_000 < maisAntigo,
    );
    totalNovos += aImportar.length;
    console.log(
      `  ${aba}: ${aImportar.length} de ${linhas.length}` +
        (doBanner.length > 0
          ? ` (primeiro do banco: ${mostrarData(maisAntigo)} UTC)`
          : " (banner vazio no banco)"),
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
