import { buscarContasComHistorico } from "./gacha-geral";
import { prisma } from "./prisma";

// Conquistas do Memory Card. Nada é gravado: tudo é calculado na hora a partir do
// que o site consegue conferir. O que a pessoa só declara (status, "zerado",
// horas digitadas) não conta.

// Jogo verificado = importado da Steam com pelo menos 1 hora
const MINUTOS_PARA_VERIFICAR = 60;

export type GrupoDeConquista = "steam" | "gacha" | "site";

export const CHAVES_DAS_CONQUISTAS = [
  "colecionador",
  "explorador",
  "maratonista",
  "devoto",
  "platinador",
  "critico",
  "popular",
  "vitrine",
  "conectado",
  "viciado",
  "arquivista",
  "sortudo",
  "persistente",
] as const;

export type ChaveDaConquista = (typeof CHAVES_DAS_CONQUISTAS)[number];

// Grupo e níveis de cada conquista num só lugar: a página "Conquistas" mostra o
// catálogo sem precisar de banco, e o cálculo abaixo usa os mesmos números.
// Três números = bronze, prata e ouro; um número = badge única.
export const CATALOGO_DE_CONQUISTAS: Record<
  ChaveDaConquista,
  { grupo: GrupoDeConquista; niveis: number[] }
> = {
  colecionador: { grupo: "steam", niveis: [10, 50, 200] },
  explorador: { grupo: "steam", niveis: [5, 10, 15] },
  maratonista: { grupo: "steam", niveis: [100, 1000, 5000] },
  devoto: { grupo: "steam", niveis: [100, 500, 1000] },
  platinador: { grupo: "steam", niveis: [1, 5, 20] },
  critico: { grupo: "steam", niveis: [5, 25, 100] },
  viciado: { grupo: "gacha", niveis: [1000, 5000, 10000] },
  arquivista: { grupo: "gacha", niveis: [1] },
  sortudo: { grupo: "gacha", niveis: [1] },
  persistente: { grupo: "gacha", niveis: [1] },
  popular: { grupo: "site", niveis: [1, 10, 50] },
  vitrine: { grupo: "site", niveis: [6] },
  conectado: { grupo: "site", niveis: [2] },
};

export type Conquista = {
  chave: ChaveDaConquista;
  grupo: GrupoDeConquista;
  valor: number;
  // Três números = bronze, prata e ouro; um número = badge única
  niveis: number[];
  // Quantos níveis já foram alcançados (0 = nenhum)
  nivel: number;
  // O que falta alcançar (o último número, se já completou tudo)
  meta: number;
};

function montar(
  chave: ChaveDaConquista,
  grupo: GrupoDeConquista,
  valor: number,
  niveis: number[] = CATALOGO_DE_CONQUISTAS[chave].niveis,
): Conquista {
  const nivel = niveis.filter((minimo) => valor >= minimo).length;
  return {
    chave,
    grupo,
    valor,
    niveis,
    nivel,
    meta: niveis[Math.min(nivel, niveis.length - 1)],
  };
}

// As que vêm da biblioteca revelam dados dela: só entram para quem pode vê-la
async function daSteam(userId: string): Promise<Conquista[]> {
  const entradas = await prisma.libraryEntry.findMany({
    where: { userId, verifiedMinutes: { gt: 0 } },
    select: {
      verifiedMinutes: true,
      rating: true,
      achievementsUnlocked: true,
      achievementsTotal: true,
      game: { select: { genres: { select: { id: true } } } },
    },
  });

  const verificados = entradas.filter(
    (entrada) => entrada.verifiedMinutes >= MINUTOS_PARA_VERIFICAR,
  );
  const generos = new Set(
    verificados.flatMap((entrada) => entrada.game.genres.map((g) => g.id)),
  );
  const minutos = entradas.reduce((soma, e) => soma + e.verifiedMinutes, 0);
  const maior = entradas.reduce((m, e) => Math.max(m, e.verifiedMinutes), 0);
  const platinados = entradas.filter(
    (e) =>
      (e.achievementsTotal ?? 0) > 0 &&
      e.achievementsUnlocked === e.achievementsTotal,
  ).length;

  return [
    montar("colecionador", "steam", verificados.length),
    montar("explorador", "steam", generos.size),
    montar("maratonista", "steam", Math.floor(minutos / 60)),
    montar("devoto", "steam", Math.floor(maior / 60)),
    montar("platinador", "steam", platinados),
    montar(
      "critico",
      "steam",
      verificados.filter((e) => e.rating !== null).length,
    ),
  ];
}

async function doSite(userId: string): Promise<Conquista[]> {
  // Só contam contas vinculadas por login (o próprio serviço confirma quem é).
  // UID de gacha digitado à mão não entra. Senha não é conexão.
  const [seguidores, vitrine, externas, sociais] = await Promise.all([
    prisma.follow.count({
      where: { followingId: userId, status: "ACCEPTED" },
    }),
    // Jogo do momento + 5 favoritos
    prisma.favoriteGame.count({ where: { userId } }),
    prisma.externalAccount.count({ where: { userId } }),
    prisma.account.findMany({
      where: { userId, providerId: { not: "credential" } },
      select: { providerId: true },
      distinct: ["providerId"],
    }),
  ]);

  return [
    montar("popular", "site", seguidores),
    montar("vitrine", "site", vitrine),
    montar("conectado", "site", externas + sociais.length),
  ];
}

// Sorte e azar, olhando todos os desejos importados (direto do jogo ou de arquivo).
// O primeiro 5★ de cada banner não vale para "sorte": o histórico pode estar cortado.
async function sorteNoGacha(contas: number[]) {
  const pulls = await prisma.gachaPull.findMany({
    where: { accountId: { in: contas } },
    orderBy: [{ accountId: "asc" }, { recordId: "asc" }],
    select: {
      accountId: true,
      bannerType: true,
      rarity: true,
    },
  });

  // Cada banner de cada conta tem o seu próprio pity
  const contadores = new Map<
    string,
    { pity: number; jaTeveCinco: boolean }
  >();
  let sortudo = false;
  let persistente = false;

  for (const pull of pulls) {
    const chave = `${pull.accountId}:${pull.bannerType}`;
    const atual = contadores.get(chave) ?? {
      pity: 0,
      jaTeveCinco: false,
    };
    atual.pity++;

    if (pull.rarity === 5) {
      // No primeiro 5★ o histórico pode estar cortado: o pity real pode ser maior,
      // então ele não vale para "sorte" (para "persistente" vale: só pode ser maior)
      if (atual.jaTeveCinco && atual.pity < 10) sortudo = true;
      if (atual.pity >= 80) persistente = true;
      atual.pity = 0;
      atual.jaTeveCinco = true;
    }
    contadores.set(chave, atual);
  }

  return { sortudo, persistente };
}

async function doGacha(userId: string, souEu: boolean): Promise<Conquista[]> {
  // Histórico privado só conta para o dono
  const contas = (await buscarContasComHistorico(userId))
    .filter((conta) => souEu || conta.historyPublic)
    .map((conta) => conta.id);
  if (!souEu && contas.length === 0) return [];

  const [total, sorte] = await Promise.all([
    // A quantidade conta tudo, inclusive o que veio de arquivo
    prisma.gachaPull.count({ where: { accountId: { in: contas } } }),
    sorteNoGacha(contas),
  ]);

  return [
    montar("viciado", "gacha", total),
    montar("arquivista", "gacha", total > 0 ? 1 : 0),
    montar("sortudo", "gacha", sorte.sortudo ? 1 : 0),
    montar("persistente", "gacha", sorte.persistente ? 1 : 0),
  ];
}

export async function buscarConquistas(
  userId: string,
  veBiblioteca: boolean,
  souEu: boolean,
): Promise<Conquista[]> {
  const [steam, gacha, site] = await Promise.all([
    veBiblioteca ? daSteam(userId) : Promise.resolve([]),
    doGacha(userId, souEu),
    doSite(userId),
  ]);
  return [...steam, ...gacha, ...site];
}
