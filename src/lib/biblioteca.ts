import { agruparAtividades } from "./agrupar-atividades";
import { prisma } from "./prisma";

// Tudo aqui é dado pessoal: sem 'use cache'.

// "Continuar jogando": os jogos que a pessoa está jogando, os mexidos mais recentemente primeiro.
export async function buscarContinuarJogando(userId: string, quantidade = 4) {
  const registros = await prisma.libraryEntry.findMany({
    where: { userId, status: "PLAYING" },
    orderBy: { updatedAt: "desc" },
    take: quantidade,
    select: {
      id: true,
      minutesPlayed: true,
      achievementsUnlocked: true,
      achievementsTotal: true,
      game: {
        select: {
          title: true,
          slug: true,
          coverImageId: true,
          timeToBeatNormally: true, // em segundos, como vem do IGDB
        },
      },
    },
  });

  return registros.map((registro) => {
    const { game, minutesPlayed } = registro;

    // Progresso estimado: tempo jogado em relação ao tempo para zerar.
    // Sem tempo para zerar no IGDB, não há como estimar (fica vazio).
    const minutosParaZerar = game.timeToBeatNormally
      ? game.timeToBeatNormally / 60
      : null;
    // Com conquistas da Steam, o progresso é o das conquistas (é o dado real);
    // sem elas, a estimativa pelo tempo para zerar.
    const total = registro.achievementsTotal ?? 0;
    const progresso =
      total > 0
        ? Math.round(((registro.achievementsUnlocked ?? 0) / total) * 100)
        : minutosParaZerar
          ? Math.min(100, Math.round((minutesPlayed / minutosParaZerar) * 100))
          : null;

    return {
      id: registro.id,
      title: game.title,
      slug: game.slug,
      coverImageId: game.coverImageId,
      horas: Math.round((minutesPlayed / 60) * 10) / 10,
      progresso,
    };
  });
}

// "Suas horas": total de horas e os gêneros em que a pessoa mais jogou.
// Um jogo com 2 gêneros conta nos dois, então a soma dos gêneros pode passar do total.
export async function buscarHorasPorGenero(userId: string, maxGeneros = 3) {
  const [registros, semHoras] = await Promise.all([
    prisma.libraryEntry.findMany({
      where: { userId, minutesPlayed: { gt: 0 } },
      select: {
        minutesPlayed: true,
        game: { select: { genres: { select: { id: true, name: true } } } },
      },
    }),
    // Jogos da biblioteca (fora da lista de desejos) que ainda não têm horas anotadas
    prisma.libraryEntry.count({
      where: { userId, minutesPlayed: 0, status: { not: "WANT_TO_PLAY" } },
    }),
  ]);

  const totalMinutos = registros.reduce((soma, r) => soma + r.minutesPlayed, 0);

  const porGenero = new Map<number, { nome: string; minutos: number }>();
  for (const registro of registros) {
    for (const genero of registro.game.genres) {
      const atual = porGenero.get(genero.id) ?? {
        nome: genero.name,
        minutos: 0,
      };
      atual.minutos += registro.minutesPlayed;
      porGenero.set(genero.id, atual);
    }
  }

  const generos = [...porGenero.values()]
    .sort((a, b) => b.minutos - a.minutos)
    .slice(0, maxGeneros)
    .map((g) => ({
      nome: g.nome,
      minutos: g.minutos,
      horas: Math.round(g.minutos / 60),
    }));

  return { totalHoras: Math.round(totalMinutos / 60), generos, semHoras };
}

// "Atividade de amigos": o que as pessoas que você segue fizeram, da mais nova para a mais velha.
// Lê o histórico (Activity), não o estado atual da biblioteca. Só atividades públicas,
// de quem não desligou "Mostrar minha atividade" (vale também para as antigas).
export async function buscarAtividadeDeQuemSegue(
  userId: string,
  quantidade = 8,
) {
  const atividades = await prisma.activity.findMany({
    where: {
      isPublic: true,
      actor: {
        activityPublic: true,
        followers: { some: { followerId: userId, status: "ACCEPTED" } },
      },
    },
    orderBy: { createdAt: "desc" },
    // Busca a mais porque o agrupamento junta várias em uma
    take: quantidade * 3,
    select: {
      id: true,
      type: true,
      status: true,
      rating: true,
      createdAt: true,
      happenedAt: true,
      actorId: true,
      gameId: true,
      feelingPrefix: true,
      feelingEmoji: true,
      feelingText: true,
      comment: true,
      actor: {
        select: {
          name: true,
          username: true,
          image: true,
          bordaDoAvatar: true,
          papel: true,
        },
      },
      game: { select: { title: true, slug: true, coverImageId: true } },
      target: { select: { name: true, username: true, papel: true } },
    },
  });
  return agruparAtividades(atividades).slice(0, quantidade);
}

// "Indicados para você": para cada gênero que a pessoa mais tem na biblioteca, um
// jogo bem avaliado que ela ainda não tem.
export async function buscarIndicados(userId: string, quantidade = 3) {
  const registros = await prisma.libraryEntry.findMany({
    where: { userId },
    select: {
      game: { select: { genres: { select: { id: true, name: true } } } },
    },
  });

  const contagem = new Map<number, { nome: string; total: number }>();
  for (const registro of registros) {
    for (const genero of registro.game.genres) {
      const atual = contagem.get(genero.id) ?? { nome: genero.name, total: 0 };
      atual.total += 1;
      contagem.set(genero.id, atual);
    }
  }

  const generos = [...contagem.entries()]
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, quantidade);

  const indicados: {
    genero: string;
    jogo: { id: number; title: string; slug: string; coverImageId: string | null };
  }[] = [];

  // Um de cada vez, para não repetir o mesmo jogo em dois gêneros
  for (const [generoId, { nome }] of generos) {
    const jogo = await prisma.game.findFirst({
      where: {
        id: { notIn: indicados.map((i) => i.jogo.id) },
        genres: { some: { id: generoId } },
        libraryEntries: { none: { userId } },
        coverImageId: { not: null },
        totalRating: { not: null },
        totalRatingCount: { gte: 100 },
      },
      orderBy: { totalRating: "desc" },
      select: { id: true, title: true, slug: true, coverImageId: true },
    });
    if (jogo) indicados.push({ genero: nome, jogo });
  }

  return indicados;
}
