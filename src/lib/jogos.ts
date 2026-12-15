import { cacheLife } from "next/cache";
import { consultarIgdb } from "./igdb";
import { TIPOS_DE_JOGO } from "./igdb-config";
import { prisma } from "./prisma";

// Monta a URL da capa no IGDB. Tamanhos: t_cover_small, t_cover_big, t_720p...
export function urlCapa(coverImageId: string, tamanho = "t_cover_big") {
  return `https://images.igdb.com/igdb/image/upload/${tamanho}/${coverImageId}.jpg`;
}

const camposDoCartao = {
  id: true,
  title: true,
  slug: true,
  coverImageId: true,
  totalRating: true,
  totalRatingCount: true,
} as const;

const maisAvaliadosPrimeiro = {
  totalRatingCount: { sort: "desc", nulls: "last" },
} as const;

// "Em alta": o ranking de popularidade do próprio IGDB (PopScore), atualizado por
// eles a cada 24 h. O tipo 3 conta os jogos marcados como "Jogando" no IGDB
// (1 seria o de visitas à página, se um dia quisermos trocar).
const POPULARIDADE_JOGANDO = 3;

export async function buscarEmAlta(quantidade = 5) {
  "use cache";
  cacheLife("hours");

  // Pede 50 porque nem todo jogo do ranking está no nosso catálogo
  const ranking = await consultarIgdb<{ game_id: number }[]>(
    "popularity_primitives",
    `fields game_id, value;
     where popularity_type = ${POPULARIDADE_JOGANDO};
     sort value desc;
     limit 50;`,
  );
  const ids = ranking.map((item) => item.game_id);

  const jogos = await prisma.game.findMany({
    where: { igdbId: { in: ids }, coverImageId: { not: null } },
    select: { ...camposDoCartao, igdbId: true },
  });

  // O banco não devolve na ordem do ranking: reordena aqui
  return jogos
    .sort((a, b) => ids.indexOf(a.igdbId) - ids.indexOf(b.igdbId))
    .slice(0, quantidade);
}

// "Mais bem avaliados": as maiores notas do IGDB. O mínimo de avaliações evita
// que um jogo com meia dúzia de notas 100 fique no topo.
export async function buscarMaisAvaliados(quantidade = 5) {
  "use cache";
  cacheLife("hours");

  return prisma.game.findMany({
    where: {
      coverImageId: { not: null },
      totalRating: { not: null },
      totalRatingCount: { gte: 200 },
    },
    orderBy: { totalRating: "desc" },
    take: quantidade,
    select: camposDoCartao,
  });
}

// "Novos jogos": os lançamentos mais recentes que já têm capa e algumas avaliações.
// Traz também a data de lançamento, que o cartão mostra embaixo do título.
export async function buscarNovosJogos(quantidade = 6) {
  "use cache";
  cacheLife("hours");

  return prisma.game.findMany({
    where: {
      coverImageId: { not: null },
      releasedAt: { lte: new Date() },
      totalRatingCount: { gte: 5 },
    },
    orderBy: { releasedAt: "desc" },
    take: quantidade,
    select: { ...camposDoCartao, releasedAt: true },
  });
}

// "Em breve": os lançamentos mais aguardados que ainda não saíram. A expectativa
// (hypes) não fica no nosso banco, então o ranking vem do IGDB e fica em cache.
export async function buscarEmBreve(quantidade = 4) {
  "use cache";
  cacheLife("hours");

  const agora = Math.floor(Date.now() / 1000);
  const ranking = await consultarIgdb<{ id: number }[]>(
    "games",
    `fields id;
     where first_release_date > ${agora} & hypes >= 5
       & game_type = (${TIPOS_DE_JOGO.join(", ")});
     sort hypes desc;
     limit 50;`,
  );
  const ids = ranking.map((item) => item.id);

  const jogos = await prisma.game.findMany({
    where: {
      igdbId: { in: ids },
      coverImageId: { not: null },
      releasedAt: { gt: new Date() },
    },
    select: { ...camposDoCartao, igdbId: true, releasedAt: true },
  });

  return jogos
    .sort((a, b) => ids.indexOf(a.igdbId) - ids.indexOf(b.igdbId))
    .slice(0, quantidade);
}

// Página do jogo: tudo o que o IGDB trouxe sobre ele. Vazio se o slug não existe.
// O slug é argumento, então o Next guarda uma versão em cache por jogo.
export async function buscarJogoPorSlug(slug: string) {
  "use cache";
  cacheLife("hours");

  return prisma.game.findUnique({
    where: { slug },
    select: {
      id: true,
      igdbId: true,
      title: true,
      slug: true,
      summary: true,
      releasedAt: true,
      coverImageId: true,
      igdbUrl: true,
      totalRating: true,
      totalRatingCount: true,
      timeToBeatHastily: true, // segundos, como vêm do IGDB
      timeToBeatNormally: true,
      timeToBeatCompletely: true,
      genres: { select: { id: true, name: true } },
      platforms: { select: { id: true, name: true } },
      companies: {
        select: {
          developer: true,
          publisher: true,
          company: { select: { id: true, name: true } },
        },
      },
    },
  });
}

// Arte larga do jogo (ou um print), para o fundo da página. O banco não guarda
// essas imagens: vêm do IGDB e ficam em cache. Se o IGDB falhar, fica sem arte.
export async function buscarArteDoJogo(igdbId: number): Promise<string | null> {
  "use cache";
  cacheLife("hours");

  try {
    const [jogo] = await consultarIgdb<
      {
        artworks?: { image_id: string }[];
        screenshots?: { image_id: string }[];
      }[]
    >(
      "games",
      `fields artworks.image_id, screenshots.image_id; where id = ${igdbId};`,
    );
    return (
      jogo?.artworks?.[0]?.image_id ?? jogo?.screenshots?.[0]?.image_id ?? null
    );
  } catch {
    return null;
  }
}
