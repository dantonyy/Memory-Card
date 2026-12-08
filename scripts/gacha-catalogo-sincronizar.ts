// Preenche o catálogo de itens do Genshin (tabela gacha_items) com nome, tipo,
// raridade e ícone, a partir dos dados públicos da Enka.Network.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-sincronizar.ts
//   pnpm exec tsx --env-file=.env scripts/gacha-catalogo-sincronizar.ts --refazer
//
// Por padrão só processa itens novos ou sem ícone. Com --refazer, confere tudo.
import { chaveDoNome } from "../src/lib/gacha-regras";
import { prisma } from "../src/lib/prisma";

const DADOS =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/";
const CDN = "https://enka.network";
// Pausa entre pedidos à Enka, para não sobrecarregar o servidor deles
const PAUSA_MS = 120;

type Avatar = {
  NameTextMapHash: number;
  SideIconName?: string;
  QualityType?: string;
};
type Arma = {
  NameTextMapHash: number;
  Icon?: string;
  Rarity: number;
};

type Candidato = {
  nameKey: string;
  name: string;
  itemType: "Character" | "Weapon";
  rarity: number;
  // Caminhos para tentar, em ordem de preferência
  opcoesDeIcone: string[];
};

async function lerJson<T>(nome: string): Promise<T> {
  const resposta = await fetch(DADOS + nome);
  if (!resposta.ok) throw new Error(`${nome}: HTTP ${resposta.status}`);
  return (await resposta.json()) as T;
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

async function main() {
  const refazer = process.argv.includes("--refazer");

  const [avatars, armas, locs] = await Promise.all([
    lerJson<Record<string, Avatar>>("avatars.json"),
    lerJson<Record<string, Arma>>("weapons.json"),
    lerJson<Record<string, Record<string, string>>>("locs.json"),
  ]);
  const nomes = locs.en;
  if (!nomes) throw new Error("locs.json sem o idioma en");

  const candidatos = new Map<string, Candidato>();
  function adicionar(candidato: Candidato) {
    if (!candidatos.has(candidato.nameKey)) {
      candidatos.set(candidato.nameKey, candidato);
    }
  }

  for (const avatar of Object.values(avatars)) {
    const nome = nomes[String(avatar.NameTextMapHash)];
    // O Viajante não sai em banner de desejos
    if (!nome || nome === "Traveler") continue;
    const qualidade = avatar.QualityType ?? "";
    const raridade = qualidade.startsWith("QUALITY_ORANGE")
      ? 5
      : qualidade === "QUALITY_PURPLE"
        ? 4
        : 0;
    if (raridade === 0 || !avatar.SideIconName) continue;
    adicionar({
      nameKey: chaveDoNome(nome),
      name: nome,
      itemType: "Character",
      rarity: raridade,
      // Retrato redondo (sem "Side_") e, se faltar, o ícone lateral
      opcoesDeIcone: [
        avatar.SideIconName.replace("_Side_", "_"),
        avatar.SideIconName,
      ],
    });
  }

  for (const arma of Object.values(armas)) {
    const nome = nomes[String(arma.NameTextMapHash)];
    // Armas de 1★ e 2★ não saem em desejos
    if (!nome || arma.Rarity < 3 || !arma.Icon) continue;
    adicionar({
      nameKey: chaveDoNome(nome),
      name: nome,
      itemType: "Weapon",
      rarity: arma.Rarity,
      opcoesDeIcone: [arma.Icon],
    });
  }

  const existentes = await prisma.gachaItem.findMany({
    where: { game: "GENSHIN" },
    select: { nameKey: true, iconPath: true },
  });
  const existentePorChave = new Map(
    existentes.map((item) => [item.nameKey, item.iconPath]),
  );

  const aProcessar = [...candidatos.values()].filter((candidato) => {
    if (refazer) return true;
    const icone = existentePorChave.get(candidato.nameKey);
    // Novo (undefined) ou existente sem ícone (null)
    return !icone;
  });

  console.log(
    `Candidatos: ${candidatos.size} | já no catálogo: ${existentes.length} | a processar: ${aProcessar.length}`,
  );

  const novos: {
    game: "GENSHIN";
    nameKey: string;
    name: string;
    itemType: string;
    rarity: number;
    iconPath: string | null;
  }[] = [];
  const semIcone: string[] = [];
  let atualizados = 0;
  let feitos = 0;

  for (const candidato of aProcessar) {
    let icone: string | null = null;
    for (const opcao of candidato.opcoesDeIcone) {
      const existe = await imagemExiste(opcao);
      await esperar(PAUSA_MS);
      if (existe) {
        icone = opcao;
        break;
      }
    }
    if (!icone) semIcone.push(candidato.name);

    if (existentePorChave.has(candidato.nameKey)) {
      // Só o ícone: nome, raridade e standardSince do catálogo ficam como estão
      await prisma.gachaItem.updateMany({
        where: { game: "GENSHIN", nameKey: candidato.nameKey },
        data: { iconPath: icone },
      });
      atualizados += 1;
    } else {
      novos.push({
        game: "GENSHIN",
        nameKey: candidato.nameKey,
        name: candidato.name,
        itemType: candidato.itemType,
        rarity: candidato.rarity,
        iconPath: icone,
      });
    }

    feitos += 1;
    if (feitos % 25 === 0) console.log(`  ... ${feitos}/${aProcessar.length}`);
  }

  if (novos.length > 0) {
    await prisma.gachaItem.createMany({ data: novos, skipDuplicates: true });
  }

  console.log("");
  console.log(`Itens novos inseridos: ${novos.length}`);
  console.log(`Itens que já existiam e receberam ícone: ${atualizados}`);
  console.log(
    `Sem nenhuma imagem na Enka (vão usar o emblema): ${semIcone.length}`,
  );
  if (semIcone.length > 0) console.log(`  ${semIcone.join(", ")}`);

  await prisma.$disconnect();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
