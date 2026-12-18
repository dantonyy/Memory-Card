// Atualiza o catálogo de itens do gacha (tabela gacha_items) a partir dos dados
// públicos da Enka.Network. Usado pelos scripts em scripts/ e pela página /admin.
import { chaveDoNome } from "./gacha-regras";
import { buscarItensDoHsr } from "./nomes-hsr";
import { prisma } from "./prisma";

export type ResultadoDaSincronia = {
  novos: number;
  atualizados: number;
  // Nomes dos itens que ficaram sem imagem
  semIcone: string[];
};

const DADOS_GENSHIN =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/";
const DADOS_HSR =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/hsr/";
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

type PersonagemEnka = {
  AvatarSideIconPath?: string;
  ActionAvatarHeadIconPath?: string;
};
type ConeEnka = { ImagePath?: string };

async function lerJsonGenshin<T>(nome: string): Promise<T> {
  const resposta = await fetch(DADOS_GENSHIN + nome);
  if (!resposta.ok) throw new Error(`${nome}: HTTP ${resposta.status}`);
  return (await resposta.json()) as T;
}

// No Honkai os dados são só um reforço: sem eles, valem os caminhos padrão
async function lerJsonHsr<T>(nome: string): Promise<T | null> {
  try {
    const resposta = await fetch(DADOS_HSR + nome);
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

// Genshin: nomes, raridades e ícones vêm dos dados públicos da Enka
export async function sincronizarCatalogoGenshin(
  refazer = false,
): Promise<ResultadoDaSincronia> {
  const [avatars, armas, locs] = await Promise.all([
    lerJsonGenshin<Record<string, Avatar>>("avatars.json"),
    lerJsonGenshin<Record<string, Arma>>("weapons.json"),
    lerJsonGenshin<Record<string, Record<string, string>>>("locs.json"),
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
  }

  if (novos.length > 0) {
    await prisma.gachaItem.createMany({ data: novos, skipDuplicates: true });
  }

  return { novos: novos.length, atualizados, semIcone };
}

const DADOS_ZZZ =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/zzz/";

type AgenteZzz = { Name: string; Rarity: number; Image?: string; CircleIcon?: string };
type EngineZzz = { ItemName: string; Rarity: number; ImagePath?: string };

async function lerJsonZzz<T>(nome: string): Promise<T> {
  const resposta = await fetch(DADOS_ZZZ + nome);
  if (!resposta.ok) throw new Error(`${nome}: HTTP ${resposta.status}`);
  return (await resposta.json()) as T;
}

// Zenless Zone Zero: agentes, W-Engines, nomes e ícones vêm dos dados públicos da Enka.
// A Enka marca o rank como 4 = S, 3 = A, 2 = B; guardamos 5, 4 e 3 (como nos outros
// jogos), assim o S vale o mesmo que um 5★. O id do jogo fica em itemId, para ligar
// os itens aos banners depois. Agentes são "Character" e W-Engines são "Weapon".
// Os 6 agentes e os 6 W-Engines de rank S do canal padrão (Stable Channel). Estão lá
// desde o lançamento do jogo (04/07/2024) e são o que "perde o 50/50" nos canais
// exclusivo e de W-Engine.
const ITENS_PADRAO_ZZZ = [
  "Nekomata",
  "Soldier 11",
  "Koleda",
  "Lycaon",
  "Grace",
  "Rina",
  "Steel Cushion",
  "Hellfire Gears",
  "The Restrained",
  "The Brimstone",
  "Fusion Compiler",
  "Weeping Cradle",
];
const PADRAO_ZZZ_DESDE = new Date("2024-07-04T00:00:00Z");

export async function sincronizarCatalogoZzz(
  refazer = false,
): Promise<ResultadoDaSincronia> {
  const [agentes, engines, locs] = await Promise.all([
    lerJsonZzz<Record<string, AgenteZzz>>("avatars.json"),
    lerJsonZzz<Record<string, EngineZzz>>("weapons.json"),
    lerJsonZzz<Record<string, Record<string, string>>>("locs.json"),
  ]);
  const nomes = locs.en;
  if (!nomes) throw new Error("locs.json sem o idioma en");

  const candidatos = new Map<string, Candidato & { itemId: string }>();
  function adicionar(candidato: Candidato & { itemId: string }) {
    if (!candidatos.has(candidato.nameKey)) {
      candidatos.set(candidato.nameKey, candidato);
    }
  }

  for (const [id, agente] of Object.entries(agentes)) {
    const nome = nomes[agente.Name];
    if (!nome || agente.Rarity < 3) continue;
    const chave = chaveDoNome(nome);
    if (!chave) continue;
    adicionar({
      itemId: id,
      nameKey: chave,
      name: nome,
      itemType: "Character",
      rarity: agente.Rarity + 1,
      opcoesDeIcone: [agente.Image, agente.CircleIcon].filter(
        (c): c is string => Boolean(c),
      ),
    });
  }

  for (const [id, engine] of Object.entries(engines)) {
    const nome = nomes[engine.ItemName];
    if (!nome || !engine.ImagePath) continue;
    const chave = chaveDoNome(nome);
    if (!chave) continue;
    adicionar({
      itemId: id,
      nameKey: chave,
      name: nome,
      itemType: "Weapon",
      rarity: engine.Rarity + 1,
      opcoesDeIcone: [engine.ImagePath],
    });
  }

  const existentes = await prisma.gachaItem.findMany({
    where: { game: "ZZZ" },
    select: { nameKey: true, iconPath: true },
  });
  const iconePorChave = new Map(existentes.map((i) => [i.nameKey, i.iconPath]));

  const aProcessar = [...candidatos.values()].filter(
    (c) => refazer || !iconePorChave.get(c.nameKey),
  );

  const novos: {
    game: "ZZZ";
    nameKey: string;
    name: string;
    itemId: string;
    itemType: string;
    rarity: number;
    iconPath: string | null;
  }[] = [];
  const semIcone: string[] = [];
  let atualizados = 0;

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

    if (iconePorChave.has(candidato.nameKey)) {
      // Só o ícone e o id do jogo: nome e raridade do catálogo ficam como estão
      await prisma.gachaItem.updateMany({
        where: { game: "ZZZ", nameKey: candidato.nameKey },
        data: { iconPath: icone, itemId: candidato.itemId },
      });
      atualizados += 1;
    } else {
      novos.push({
        game: "ZZZ",
        nameKey: candidato.nameKey,
        name: candidato.name,
        itemId: candidato.itemId,
        itemType: candidato.itemType,
        rarity: candidato.rarity,
        iconPath: icone,
      });
    }
  }

  if (novos.length > 0) {
    await prisma.gachaItem.createMany({ data: novos, skipDuplicates: true });
  }

  // Marca os itens do canal padrão (só os que ainda não têm data)
  await prisma.gachaItem.updateMany({
    where: {
      game: "ZZZ",
      standardSince: null,
      nameKey: { in: ITENS_PADRAO_ZZZ.map(chaveDoNome) },
    },
    data: { standardSince: PADRAO_ZZZ_DESDE },
  });

  return { novos: novos.length, atualizados, semIcone };
}

// O caminho que a Enka informa vem sem o prefixo "/ui/hsr/"
function comPrefixo(caminho: string | undefined): string[] {
  if (!caminho) return [];
  return [`/ui/hsr/${caminho.replace(/^\/+/, "")}`];
}

type ItemVisto = {
  itemId: string;
  name: string | null;
  itemType: string | null;
  rarity: number;
};

// Itens que aparecem em algum banner, mesmo que ninguém os tenha puxado
async function itensDosBanners(): Promise<ItemVisto[]> {
  const banners = await prisma.gachaBanner.findMany({
    where: { game: "HSR" },
    select: { featuredItemId: true, featuredFourIds: true },
  });
  if (banners.length === 0) return [];

  const raridades = new Map<string, number>();
  for (const banner of banners) {
    for (const id of banner.featuredFourIds ?? []) raridades.set(id, 4);
    raridades.set(banner.featuredItemId, 5);
  }

  const nomes = await buscarItensDoHsr();
  return [...raridades].flatMap(([itemId, rarity]) => {
    const item = nomes.get(itemId);
    return item
      ? [{ itemId, rarity, name: item.name, itemType: item.itemType }]
      : [];
  });
}

// Honkai: os nomes vêm dos desejos importados e dos banners; aqui achamos a imagem
export async function sincronizarCatalogoHsr(
  refazer = false,
): Promise<ResultadoDaSincronia> {
  const [personagensEnka, conesEnka] = await Promise.all([
    lerJsonHsr<Record<string, PersonagemEnka>>("honker_characters.json"),
    lerJsonHsr<Record<string, ConeEnka>>("honker_weps.json"),
  ]);
  // 4★ e 5★ já vistos nos desejos de qualquer conta de HSR (um por item)
  const puxados = await prisma.gachaPull.findMany({
    where: { account: { game: "HSR" }, rarity: { gte: 4 }, name: { not: null } },
    distinct: ["itemId"],
    select: { itemId: true, name: true, itemType: true, rarity: true },
  });
  const doBanner = await itensDosBanners();
  const jaPuxados = new Set(puxados.map((item) => item.itemId));
  const vistos: ItemVisto[] = [
    ...puxados,
    ...doBanner.filter((item) => !jaPuxados.has(item.itemId)),
  ];

  const existentes = await prisma.gachaItem.findMany({
    where: { game: "HSR" },
    select: { nameKey: true, iconPath: true, itemId: true },
  });
  // Liga o id do jogo aos itens que já estavam no catálogo
  const semId = new Set(
    existentes.filter((i) => !i.itemId).map((i) => i.nameKey),
  );
  for (const item of vistos) {
    if (!item.name || !semId.has(chaveDoNome(item.name))) continue;
    await prisma.gachaItem.updateMany({
      where: { game: "HSR", nameKey: chaveDoNome(item.name) },
      data: { itemId: item.itemId },
    });
  }
  const iconePorChave = new Map(existentes.map((i) => [i.nameKey, i.iconPath]));

  const aProcessar = vistos.filter((item) => {
    if (refazer || !item.name) return true;
    return !iconePorChave.get(chaveDoNome(item.name));
  });
  let inseridos = 0;
  let atualizados = 0;
  const semIcone: string[] = [];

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
    if (!icone) semIcone.push(item.name);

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
          itemId: id,
          iconPath: icone,
        },
      });
      iconePorChave.set(chave, icone);
      inseridos += 1;
    }
  }

  return { novos: inseridos, atualizados, semIcone };
}

// Wuthering Waves: Ressonantes, armas, nomes, raridades e imagens vêm da API pública
// do encore.moe. Os ids deles são os mesmos que o histórico de Convocações usa
// (resourceId), então ficam em itemId. O iconPath é o endereço COMPLETO da imagem
// (o IconeDoItem aceita endereço completo ou caminho do CDN da Enka).
const API_WUWA = "https://api.encore.moe/en/";
const HOST_DAS_IMAGENS_WUWA = "https://api-v2.encore.moe/";

type RessonanteWuwa = {
  Id: number;
  Name: string;
  QualityId: number;
  RoleHeadIcon?: string;
};
type ArmaWuwa = { Id: number; Name: string; QualityId: number; Icon?: string };

async function lerJsonWuwa<T>(nome: string): Promise<T> {
  const resposta = await fetch(API_WUWA + nome, {
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!resposta.ok) throw new Error(`${nome}: HTTP ${resposta.status}`);
  return (await resposta.json()) as T;
}

// Só aceita imagem do host esperado (o endereço vem de fora)
function iconeWuwa(endereco: string | undefined): string | null {
  return endereco && endereco.startsWith(HOST_DAS_IMAGENS_WUWA)
    ? endereco
    : null;
}

export async function sincronizarCatalogoWuwa(
  refazer = false,
): Promise<ResultadoDaSincronia> {
  const [ressonantes, armas] = await Promise.all([
    lerJsonWuwa<{ roleList?: RessonanteWuwa[] }>("character"),
    lerJsonWuwa<{ weapons?: ArmaWuwa[] }>("weapon"),
  ]);
  if (!ressonantes.roleList || !armas.weapons) {
    throw new Error("encore.moe: formato inesperado");
  }

  const candidatos = new Map<
    string,
    {
      nameKey: string;
      name: string;
      itemId: string;
      itemType: "Character" | "Weapon";
      rarity: number;
      iconPath: string | null;
    }
  >();
  function adicionar(c: {
    name: string;
    id: number;
    itemType: "Character" | "Weapon";
    rarity: number;
    icone: string | undefined;
  }) {
    const nameKey = chaveDoNome(c.name);
    // Itens de 1★ e 2★ não saem em Convocações
    if (!nameKey || c.rarity < 3 || candidatos.has(nameKey)) return;
    candidatos.set(nameKey, {
      nameKey,
      name: c.name,
      itemId: String(c.id),
      itemType: c.itemType,
      rarity: c.rarity,
      iconPath: iconeWuwa(c.icone),
    });
  }
  for (const r of ressonantes.roleList) {
    adicionar({
      name: r.Name,
      id: r.Id,
      itemType: "Character",
      rarity: r.QualityId,
      icone: r.RoleHeadIcon,
    });
  }
  for (const a of armas.weapons) {
    adicionar({
      name: a.Name,
      id: a.Id,
      itemType: "Weapon",
      rarity: a.QualityId,
      icone: a.Icon,
    });
  }

  const existentes = await prisma.gachaItem.findMany({
    where: { game: "WUWA" },
    select: { nameKey: true, iconPath: true },
  });
  const iconePorChave = new Map(existentes.map((i) => [i.nameKey, i.iconPath]));

  const novos: {
    game: "WUWA";
    nameKey: string;
    name: string;
    itemId: string;
    itemType: string;
    rarity: number;
    iconPath: string | null;
  }[] = [];
  const semIcone: string[] = [];
  let atualizados = 0;

  for (const c of candidatos.values()) {
    if (!c.iconPath) semIcone.push(c.name);
    if (iconePorChave.has(c.nameKey)) {
      if (!refazer && iconePorChave.get(c.nameKey)) continue;
      // Só o ícone e o id do jogo: o resto do catálogo fica como está
      await prisma.gachaItem.updateMany({
        where: { game: "WUWA", nameKey: c.nameKey },
        data: { iconPath: c.iconPath, itemId: c.itemId },
      });
      atualizados += 1;
    } else {
      novos.push({ game: "WUWA", ...c });
    }
  }

  if (novos.length > 0) {
    await prisma.gachaItem.createMany({ data: novos, skipDuplicates: true });
  }
  return { novos: novos.length, atualizados, semIcone };
}
