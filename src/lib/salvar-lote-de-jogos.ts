// Grava um lote de jogos do IGDB fazendo o mínimo de idas ao banco.
// A maioria dos "atualizados" do IGDB não muda nada do que guardamos, então
// primeiro comparamos (uma consulta só) e gravamos apenas o que mudou.
// Importar um jogo avulso continua em importar-jogo.ts (salvarJogo).
import type { JogoIgdbCompleto, TempoParaZerarIgdb } from "./importar-jogo";
import { prisma } from "./prisma";

// Quantos jogos são gravados ao mesmo tempo
const EM_PARALELO = 6;

type Empresa = {
  id: number;
  nome: string;
  developer: boolean;
  publisher: boolean;
};

// A mesma empresa pode vir repetida (uma vez como dev, outra como publisher)
function empresasDoJogo(jogo: JogoIgdbCompleto): Empresa[] {
  const mapa = new Map<number, Empresa>();
  for (const item of jogo.involved_companies ?? []) {
    const atual = mapa.get(item.company.id) ?? {
      id: item.company.id,
      nome: item.company.name,
      developer: false,
      publisher: false,
    };
    atual.developer = atual.developer || (item.developer ?? false);
    atual.publisher = atual.publisher || (item.publisher ?? false);
    mapa.set(atual.id, atual);
  }
  return [...mapa.values()];
}

function data(segundos: number | undefined): Date | null {
  return segundos ? new Date(segundos * 1000) : null;
}

function camposDoJogo(jogo: JogoIgdbCompleto, tempo?: TempoParaZerarIgdb) {
  return {
    title: jogo.name,
    slug: jogo.slug,
    summary: jogo.summary ?? null,
    igdbUrl: jogo.url ?? null,
    releasedAt: data(jogo.first_release_date),
    coverImageId: jogo.cover?.image_id ?? null,
    criticRating: jogo.aggregated_rating ?? null,
    criticRatingCount: jogo.aggregated_rating_count ?? null,
    totalRating: jogo.total_rating ?? null,
    totalRatingCount: jogo.total_rating_count ?? null,
    // Sem dado novo de tempo, o que já temos fica como está
    ...(tempo
      ? {
          timeToBeatHastily: tempo.hastily ?? null,
          timeToBeatNormally: tempo.normally ?? null,
          timeToBeatCompletely: tempo.completely ?? null,
          timeToBeatCount: tempo.count ?? null,
        }
      : {}),
  };
}

// Mesmos itens, em qualquer ordem
function iguais(a: (string | number)[], b: (string | number)[]): boolean {
  return a.length === b.length && [...a].sort().join() === [...b].sort().join();
}

const chaveDaEmpresa = (id: number, developer: boolean, publisher: boolean) =>
  `${id}:${developer}:${publisher}`;

export async function salvarLoteDeJogos(
  jogos: JogoIgdbCompleto[],
  tempos: Map<number, TempoParaZerarIgdb>,
): Promise<{ alterados: number; falhas: number }> {
  const existentes = await prisma.game.findMany({
    where: { igdbId: { in: jogos.map((jogo) => jogo.id) } },
    include: {
      genres: { select: { id: true } },
      platforms: { select: { id: true } },
      companies: {
        select: { companyId: true, developer: true, publisher: true },
      },
    },
  });
  const porIgdbId = new Map(existentes.map((jogo) => [jogo.igdbId, jogo]));

  // O que precisa ser gravado em cada jogo
  const mudancas = jogos.flatMap((jogo) => {
    const atual = porIgdbId.get(jogo.id);
    const campos = camposDoJogo(jogo, tempos.get(jogo.id));
    const generos = (jogo.genres ?? []).map((g) => ({ id: g.id }));
    const plataformas = (jogo.platforms ?? []).map((p) => ({ id: p.id }));
    const empresas = empresasDoJogo(jogo);

    const mudouCampo =
      !atual ||
      Object.entries(campos).some(([nome, valor]) => {
        const antes = atual[nome as keyof typeof campos];
        return valor instanceof Date
          ? !(antes instanceof Date) || antes.getTime() !== valor.getTime()
          : antes !== valor;
      });
    const mudouGenero =
      !atual ||
      !iguais(
        atual.genres.map((g) => g.id),
        generos.map((g) => g.id),
      );
    const mudouPlataforma =
      !atual ||
      !iguais(
        atual.platforms.map((p) => p.id),
        plataformas.map((p) => p.id),
      );
    const mudouEmpresa =
      !atual ||
      !iguais(
        atual.companies.map((c) =>
          chaveDaEmpresa(c.companyId, c.developer, c.publisher),
        ),
        empresas.map((e) => chaveDaEmpresa(e.id, e.developer, e.publisher)),
      );

    if (!mudouCampo && !mudouGenero && !mudouPlataforma && !mudouEmpresa) {
      return [];
    }
    return [
      {
        jogo,
        atual,
        campos,
        generos,
        plataformas,
        empresas,
        mudouGenero,
        mudouPlataforma,
        mudouEmpresa,
      },
    ];
  });

  if (mudancas.length === 0) return { alterados: 0, falhas: 0 };

  // Gêneros, plataformas e empresas novos: criados de uma vez, antes dos jogos.
  // (Mudança de nome de um que já existe fica por conta do script completo.)
  const semRepetir = <T extends { id: number }>(itens: T[]) => [
    ...new Map(itens.map((item) => [item.id, item])).values(),
  ];
  await prisma.genre.createMany({
    data: semRepetir(mudancas.flatMap((m) => m.jogo.genres ?? [])).map(
      ({ id, name }) => ({ id, name }),
    ),
    skipDuplicates: true,
  });
  await prisma.platform.createMany({
    data: semRepetir(mudancas.flatMap((m) => m.jogo.platforms ?? [])).map(
      ({ id, name }) => ({ id, name }),
    ),
    skipDuplicates: true,
  });
  await prisma.company.createMany({
    data: semRepetir(mudancas.flatMap((m) => m.empresas)).map(
      ({ id, nome }) => ({ id, name: nome }),
    ),
    skipDuplicates: true,
  });

  let alterados = 0;
  let falhas = 0;

  async function gravar(mudanca: (typeof mudancas)[number]) {
    const { jogo, atual, campos, generos, plataformas } = mudanca;
    const comum = {
      ...campos,
      igdbUpdatedAt: data(jogo.updated_at),
      syncedAt: new Date(),
    };
    const vinculos = mudanca.empresas.map((e) => ({
      companyId: e.id,
      developer: e.developer,
      publisher: e.publisher,
    }));

    try {
      // Uma escrita "aninhada" do Prisma já é uma transação
      if (!atual) {
        await prisma.game.create({
          data: {
            igdbId: jogo.id,
            ...comum,
            genres: { connect: generos },
            platforms: { connect: plataformas },
            companies: { create: vinculos },
          },
        });
      } else {
        await prisma.game.update({
          where: { id: atual.id },
          data: {
            ...comum,
            ...(mudanca.mudouGenero ? { genres: { set: generos } } : {}),
            ...(mudanca.mudouPlataforma
              ? { platforms: { set: plataformas } }
              : {}),
            ...(mudanca.mudouEmpresa
              ? { companies: { deleteMany: {}, create: vinculos } }
              : {}),
          },
        });
      }
      alterados++;
    } catch (erro) {
      falhas++;
      console.error(
        `Falha no jogo ${jogo.id} (${jogo.name}):`,
        erro instanceof Error ? erro.message : erro,
      );
    }
  }

  for (let i = 0; i < mudancas.length; i += EM_PARALELO) {
    await Promise.all(mudancas.slice(i, i + EM_PARALELO).map(gravar));
  }

  return { alterados, falhas };
}
