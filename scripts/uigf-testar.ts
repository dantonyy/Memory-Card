// Lê um arquivo UIGF e imprime só um resumo (nada é gravado no banco).
// O arquivo fica FORA da pasta do projeto, para nunca ir parar no Git.
//
// Uso: pnpm exec tsx scripts/uigf-testar.ts "C:\caminho\do\arquivo.json"

import { readFileSync } from "node:fs";
import { lerUigf } from "../src/lib/uigf";

function contar<T>(itens: T[], chave: (item: T) => string) {
  const contagem: Record<string, number> = {};
  for (const item of itens) {
    const valor = chave(item);
    contagem[valor] = (contagem[valor] ?? 0) + 1;
  }
  return contagem;
}

function principal() {
  const caminho = process.argv[2];
  if (!caminho) {
    console.log(
      'Uso: pnpm exec tsx scripts/uigf-testar.ts "C:\\caminho\\arquivo.json"',
    );
    process.exit(1);
  }

  const resultado = lerUigf(readFileSync(caminho, "utf8"));
  if (!resultado.ok) {
    console.log("Não deu para ler o arquivo. Motivo:", resultado.erro);
    process.exit(1);
  }

  for (const conta of resultado.contas) {
    console.log(
      `\n=== ${conta.game} · UID terminado em ...${conta.uid.slice(-3)} ===`,
    );
    console.log("Pulls lidos:", conta.pulls.length);
    console.log("Descartados:", JSON.stringify(conta.descartados));

    const primeiro = conta.pulls[0];
    const ultimo = conta.pulls[conta.pulls.length - 1];
    if (primeiro && ultimo) {
      console.log("Primeiro pull (UTC):", primeiro.pulledAt.toISOString());
      console.log("Último pull (UTC):  ", ultimo.pulledAt.toISOString());
    }

    console.log(
      "Por tipo de banner:",
      JSON.stringify(contar(conta.pulls, (p) => p.bannerType)),
    );
    console.log(
      "Por raridade:",
      JSON.stringify(contar(conta.pulls, (p) => String(p.rarity))),
    );

    // Os 5★ distintos (id, tipo, nome e quantas vezes), para conferir o pool padrão
    const cincoEstrelas = new Map<string, number>();
    for (const pull of conta.pulls) {
      if (pull.rarity !== 5) continue;
      const linha = `${pull.itemId} | ${pull.itemType ?? "-"} | ${pull.name ?? "(sem nome)"}`;
      cincoEstrelas.set(linha, (cincoEstrelas.get(linha) ?? 0) + 1);
    }
    console.log("5★ distintos:");
    for (const [linha, vezes] of cincoEstrelas)
      console.log(`  ${linha} x${vezes}`);
  }
}

principal();
