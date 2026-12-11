// Preenche o catálogo do Honkai: Star Rail (tabela gacha_items) com os 4★ e 5★
// que aparecem nos desejos já importados, junto com o ícone da Enka.Network.
// Diferente do script do Genshin, aqui os nomes vêm dos próprios desejos
// (já em inglês), então só precisamos descobrir a imagem de cada item.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-hsr-sincronizar.ts
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-hsr-sincronizar.ts --refazer
// Rode de novo depois de importar desejos com itens novos.
import { chaveDoNome } from "../src/lib/gacha-regras";
import { prisma } from "../src/lib/prisma";

const DADOS =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/hsr/";
const CDN = "https://enka.network";
const PAUSA_MS = 120;

type PersonagemEnka = {
  AvatarSideIconPath?: string;
  ActionAvatarHeadIconPath?: string;
};
type ConeEnka = { ImagePath?: string };

async function lerJson<T>(nome: string): Promise<T | null> {
  try {
    const resposta = await fetch(DADOS + nome);
    if (!resposta.ok) return null;
    return (await resposta.json()) as T;
  } catch {
    return null;
  }
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

async function imagemExiste(caminho: string): Promise<boolean> {
  try {
    const resposta = await fetch(CDN + caminho, { method: "HEAD" });
    const tipo = resposta.headers.get("content-type") ?? "";
    return resposta.ok && tipo.startsWith("image/");
  } catch {
    return false;
  }
}

// O caminho que a Enka informa vem sem o prefixo "/ui/hsr/"
function comPrefixo(caminho: string | undefined): string[] {
  if (!caminho) return [];
  return [`/ui/hsr/${caminho.replace(/^\/+/, "")}`];
}

async function main() {
  const refazer = process.argv.includes("--refazer");

  const [personagensEnka, conesEnka] = await Promise.all([
    lerJson<Record<string, PersonagemEnka>>("honker_characters.json"),
    lerJson<Record<string, ConeEnka>>("honker_weps.json"),
  ]);
  console.log(
    `Dados da Enka: personagens ${personagensEnka ? "ok" : "indisponível (uso só os caminhos padrão)"} | cones ${conesEnka ? "ok" : "indisponível (uso só os caminhos padrão)"}`,
  );

  // 4★ e 5★ já vistos nos desejos de qualquer conta de HSR (um por item)
  const vistos = await prisma.gachaPull.findMany({
    where: { account: { game: "HSR" }, rarity: { gte: 4 }, name: { not: null } },
    distinct: ["itemId"],
    select: { itemId: true, name: true, itemType: true, rarity: true },
  });

  const existentes = await prisma.gachaItem.findMany({
    where: { game: "HSR" },
    select: { nameKey: true, iconPath: true },
  });
  const iconePorChave = new Map(existentes.map((i) => [i.nameKey, i.iconPath]));

  const aProcessar = vistos.filter((item) => {
    if (refazer || !item.name) return true;
    return !iconePorChave.get(chaveDoNome(item.name));
  });
  console.log(
    `Itens 4★/5★ vistos: ${vistos.length} | já no catálogo: ${existentes.length} | a processar: ${aProcessar.length}`,
  );

  let inseridos = 0;
  let atualizados = 0;
  const semIcone: string[] = [];
  const exemplos = new Map<string, string>();

  for (const item of aProcessar) {
    if (!item.name) continue;
    const ehCone = item.itemType === "Light Cone";
    const id = item.itemId;

    const opcoes = ehCone
      ? [
          ...comPrefixo(conesEnka?.[id]?.ImagePath),
          `/ui/hsr/SpriteOutput/LightConeFigures/${id}.png`,
          `/ui/hsr/SpriteOutput/LightConeMediumIcon/${id}.png`,
          `/ui/hsr/SpriteOutput/LightConeIcon/${id}.png`,
        ]
      : [
          `/ui/hsr/SpriteOutput/AvatarRoundIcon/Avatar/${id}.png`,
          ...comPrefixo(personagensEnka?.[id]?.ActionAvatarHeadIconPath),
          ...comPrefixo(personagensEnka?.[id]?.AvatarSideIconPath),
        ];

    let icone: string | null = null;
    for (const opcao of opcoes) {
      const existe = await imagemExiste(opcao);
      await esperar(PAUSA_MS);
      if (existe) {
        icone = opcao;
        break;
      }
    }
    if (icone) {
      exemplos.set(ehCone ? "cone de luz" : "personagem", icone);
    } else {
      semIcone.push(item.name);
    }

    const chave = chaveDoNome(item.name);
    if (iconePorChave.has(chave)) {
      // Só o ícone: o resto do catálogo fica como está
      await prisma.gachaItem.updateMany({
        where: { game: "HSR", nameKey: chave },
        data: { iconPath: icone },
      });
      atualizados += 1;
    } else {
      await prisma.gachaItem.create({
        data: {
          game: "HSR",
          nameKey: chave,
          name: item.name,
          itemType: ehCone ? "Light Cone" : "Character",
          rarity: item.rarity,
          iconPath: icone,
        },
      });
      iconePorChave.set(chave, icone);
      inseridos += 1;
    }
  }

  console.log("");
  console.log(`Itens novos inseridos: ${inseridos}`);
  console.log(`Itens que já existiam e foram atualizados: ${atualizados}`);
  for (const [tipo, caminho] of exemplos) {
    console.log(`Exemplo de caminho que funcionou (${tipo}): ${caminho}`);
  }
  console.log(`Sem imagem na Enka (vão usar a inicial do nome): ${semIcone.length}`);
  if (semIcone.length > 0) console.log(`  ${semIcone.join(", ")}`);

  await prisma.$disconnect();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
