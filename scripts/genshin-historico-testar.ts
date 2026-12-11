// Teste local: lê o link do histórico no registro do jogo (output_log.txt),
// busca o histórico na HoYoverse e imprime só um RESUMO.
// Nada é gravado no banco e a chave NUNCA é impressa.
//
// Antes de rodar: abra o Genshin, entre em Desejos > Histórico e espere carregar.
// Uso: pnpm exec tsx scripts/genshin-historico-testar.ts

import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { buscarHistorico } from "../src/lib/hoyo-historico";
import { lerLinkDoHistorico } from "../src/lib/hoyo-link";

function contar<T>(itens: T[], chave: (item: T) => string) {
  const contagem: Record<string, number> = {};
  for (const item of itens) {
    const valor = chave(item);
    contagem[valor] = (contagem[valor] ?? 0) + 1;
  }
  return contagem;
}

async function principal() {
  const caminho = join(
    homedir(),
    "AppData",
    "LocalLow",
    "miHoYo",
    "Genshin Impact",
    "output_log.txt",
  );

  let texto: string;
  try {
    texto = readFileSync(caminho, "utf8");
  } catch {
    console.log("Não achei o output_log.txt do Genshin neste computador.");
    process.exit(1);
  }

  // Pega o link mais recente do registro (a chave nunca é impressa)
  const achados = texto.match(/https:\/\/[^\s"'<>]*authkey=[^\s"'<>]*/g) ?? [];
  const link = achados[achados.length - 1];
  if (!link) {
    console.log(
      "Não achei o link do histórico. Abra o histórico de desejos no jogo e rode de novo.",
    );
    process.exit(1);
  }

  const parametros = lerLinkDoHistorico(link, "GENSHIN");
  if (!parametros) {
    console.log("Achei um link, mas ele não passou na validação.");
    process.exit(1);
  }
  console.log(
    `Link lido: servidor ${parametros.region}, jogo ${parametros.gameBiz}, chave de ${parametros.authkey.length} caracteres (não exibida).`,
  );
  console.log("Buscando o histórico (pode levar alguns minutos)...");

  const resultado = await buscarHistorico("GENSHIN", parametros, (progresso) => {
    if (progresso.concluido) {
      console.log(
        `  banner ${progresso.banner}: ${progresso.paginas} página(s); total até agora: ${progresso.pulls} pulls`,
      );
    }
  });

  if (!resultado.ok) {
    console.log(
      `Falhou: ${resultado.erro}${resultado.retcode !== undefined ? ` (retcode ${resultado.retcode})` : ""}`,
    );
    process.exit(1);
  }

  const { conta } = resultado;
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

  // Os 5★ distintos (id, tipo, nome e quantas vezes)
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

principal().catch(() => {
  // Sem detalhes de propósito: um erro de rede poderia conter a URL com a chave
  console.error("Falhou por um erro inesperado.");
  process.exit(1);
});
