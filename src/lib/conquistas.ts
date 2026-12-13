import { prisma } from "./prisma";

// Conquistas do Memory Card. Nada é gravado: tudo é calculado na hora a partir do
// que o site consegue conferir. O que a pessoa só declara (status, "zerado",
// horas digitadas) não conta.

// Jogo verificado = importado da Steam com pelo menos 1 hora
const MINUTOS_PARA_VERIFICAR = 60;

export type GrupoDeConquista = "steam" | "site";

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
] as const;

export type ChaveDaConquista = (typeof CHAVES_DAS_CONQUISTAS)[number];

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
  niveis: number[],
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
    montar("colecionador", "steam", verificados.length, [10, 50, 200]),
    montar("explorador", "steam", generos.size, [5, 10, 15]),
    montar("maratonista", "steam", Math.floor(minutos / 60), [100, 1000, 5000]),
    montar("devoto", "steam", Math.floor(maior / 60), [100, 500, 1000]),
    montar("platinador", "steam", platinados, [1, 5, 20]),
    montar(
      "critico",
      "steam",
      verificados.filter((e) => e.rating !== null).length,
      [5, 25, 100],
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
    montar("popular", "site", seguidores, [1, 10, 50]),
    montar("vitrine", "site", vitrine, [6]),
    montar("conectado", "site", externas + sociais.length, [2]),
  ];
}

export async function buscarConquistas(
  userId: string,
  veBiblioteca: boolean,
): Promise<Conquista[]> {
  const [steam, site] = await Promise.all([
    veBiblioteca ? daSteam(userId) : Promise.resolve([]),
    doSite(userId),
  ]);
  return [...steam, ...site];
}
