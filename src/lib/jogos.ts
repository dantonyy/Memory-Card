import { cacheLife } from "next/cache";
import { consultarIgdb } from "./igdb";
import { TIPOS_DE_JOGO } from "./igdb-config";
import { prisma } from "./prisma";

// A função urlCapa mudou para ./capa; esta linha mantém os imports antigos funcionando
export { urlCapa } from "./capa";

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

// Posição de cada jogo no ranking "jogando" do IGDB: só os ids do IGDB, em ordem
// (até 500). Serve para dizer "este jogo é o #8 no IGDB" ao lado de outra lista.
export async function buscarRankingDoIgdb(): Promise<number[]> {
  "use cache";
  cacheLife("hours");

  const ranking = await consultarIgdb<{ game_id: number }[]>(
    "popularity_primitives",
    `fields game_id, value;
     where popularity_type = ${POPULARIDADE_JOGANDO};
     sort value desc;
     limit 500;`,
  );
  return ranking.map((item) => item.game_id);
}

// Ranking do próprio site: quantas pessoas marcaram cada jogo como "Jogando".
// Empate: vem primeiro o jogo marcado como "Jogando" há menos tempo.
// Só números por jogo, nada de quem é a pessoa (por isso pode ficar em cache).
export async function buscarRankingDoSite(): Promise<
  { gameId: number; jogando: number }[]
> {
  "use cache";
  cacheLife("minutes");

  const linhas = await prisma.libraryEntry.groupBy({
    by: ["gameId"],
    where: { status: "PLAYING" },
    _count: { _all: true },
    _max: { statusChangedAt: true },
    orderBy: [
      { _count: { gameId: "desc" } },
      { _max: { statusChangedAt: "desc" } },
    ],
    take: 200,
  });
  return linhas.map((linha) => ({
    gameId: linha.gameId,
    jogando: linha._count._all,
  }));
}

// "Mais jogados aqui": os jogos com mais gente jogando no Memory Card
export async function buscarMaisJogadosNoSite(quantidade = 5) {
  "use cache";
  cacheLife("minutes");

  // Pega mais do que o necessário porque jogo sem capa não entra na lista
  const ranking = (await buscarRankingDoSite()).slice(0, 30);
  const jogos = await prisma.game.findMany({
    where: {
      id: { in: ranking.map((item) => item.gameId) },
      coverImageId: { not: null },
    },
    select: { ...camposDoCartao, igdbId: true },
  });
  const porId = new Map(jogos.map((jogo) => [jogo.id, jogo]));

  return ranking
    .flatMap((item) => {
      const jogo = porId.get(item.gameId);
      return jogo ? [{ ...jogo, jogando: item.jogando }] : [];
    })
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

  // Jogo recém-lançado ainda não tem avaliações. Para ele não ficar de fora, entram
  // também os lançados nos últimos 60 dias que tinham expectativa alta no IGDB.
  let aguardados: number[] = [];
  try {
    const agora = Math.floor(Date.now() / 1000);
    const lista = await consultarIgdb<{ id: number }[]>(
      "games",
      `fields id;
       where first_release_date > ${agora - 60 * 24 * 60 * 60}
         & first_release_date <= ${agora} & hypes >= 5
         & game_type = (${TIPOS_DE_JOGO.join(", ")});
       sort first_release_date desc;
       limit 50;`,
    );
    aguardados = lista.map((item) => item.id);
  } catch {
    // IGDB fora do ar: fica só com o critério das avaliações
  }

  return prisma.game.findMany({
    where: {
      coverImageId: { not: null },
      releasedAt: { lte: new Date() },
      OR: [{ totalRatingCount: { gte: 5 } }, { igdbId: { in: aguardados } }],
    },
    orderBy: { releasedAt: "desc" },
    take: quantidade,
    select: { ...camposDoCartao, releasedAt: true },
  });
}

// Abas do bloco "Lançamentos" do Início. Todas só trazem jogos já lançados.
const NOVE_MESES_EM_DIAS = 90;
const GENERO_INDIE = 32;

// "Mais esperados": os recém-lançados que tinham mais expectativa (hypes) no IGDB.
// Como em "Em breve", o ranking vem do IGDB e fica em cache.
export async function buscarMaisEsperadosLancados(quantidade = 4) {
  "use cache";
  cacheLife("hours");

  const agora = Math.floor(Date.now() / 1000);
  const ranking = await consultarIgdb<{ id: number }[]>(
    "games",
    `fields id;
     where first_release_date > ${agora - NOVE_MESES_EM_DIAS * 24 * 60 * 60}
       & first_release_date <= ${agora} & hypes >= 5
       & game_type = (${TIPOS_DE_JOGO.join(", ")});
     sort hypes desc;
     limit 50;`,
  );
  const ids = ranking.map((item) => item.id);

  const jogos = await prisma.game.findMany({
    where: { igdbId: { in: ids }, coverImageId: { not: null } },
    select: { ...camposDoCartao, igdbId: true, releasedAt: true },
  });

  return jogos
    .sort((a, b) => ids.indexOf(a.igdbId) - ids.indexOf(b.igdbId))
    .slice(0, quantidade);
}

// "Mais avaliados": melhores notas entre os lançados nos últimos 90 dias
export async function buscarMaisAvaliadosLancados(quantidade = 4) {
  "use cache";
  cacheLife("hours");

  const agora = new Date();
  const inicio = new Date(
    agora.getTime() - NOVE_MESES_EM_DIAS * 24 * 60 * 60 * 1000,
  );

  return prisma.game.findMany({
    where: {
      coverImageId: { not: null },
      releasedAt: { gte: inicio, lte: agora },
      totalRating: { not: null },
      totalRatingCount: { gte: 5 },
    },
    orderBy: { totalRating: "desc" },
    take: quantidade,
    select: { ...camposDoCartao, releasedAt: true },
  });
}

// "Indie": os lançamentos mais recentes com o gênero Indie
export async function buscarIndiesLancados(quantidade = 4) {
  "use cache";
  cacheLife("hours");

  return prisma.game.findMany({
    where: {
      coverImageId: { not: null },
      releasedAt: { lte: new Date() },
      totalRatingCount: { gte: 5 },
      genres: { some: { id: GENERO_INDIE } },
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

// Capturas de tela do jogo (ids de imagem do IGDB, até 8). Também vêm do IGDB e
// ficam em cache; se falhar, a seção simplesmente não aparece.
export async function buscarCapturasDoJogo(igdbId: number): Promise<string[]> {
  "use cache";
  cacheLife("hours");

  try {
    const [jogo] = await consultarIgdb<{ screenshots?: { image_id: string }[] }[]>(
      "games",
      `fields screenshots.image_id; where id = ${igdbId};`,
    );
    return (jogo?.screenshots ?? []).slice(0, 8).map((c) => c.image_id);
  } catch {
    return [];
  }
}
