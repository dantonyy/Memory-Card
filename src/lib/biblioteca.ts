import { prisma } from "./prisma";

// Tudo aqui é dado pessoal: sem 'use cache'.

// "Continuar jogando": os jogos que a pessoa está jogando, os mexidos mais recentemente primeiro.
export async function buscarContinuarJogando(userId: string, quantidade = 3) {
  const registros = await prisma.libraryEntry.findMany({
    where: { userId, status: "PLAYING" },
    orderBy: { updatedAt: "desc" },
    take: quantidade,
    select: {
      id: true,
      minutesPlayed: true,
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
    const progresso = minutosParaZerar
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
  const registros = await prisma.libraryEntry.findMany({
    where: { userId, minutesPlayed: { gt: 0 } },
    select: {
      minutesPlayed: true,
      game: { select: { genres: { select: { id: true, name: true } } } },
    },
  });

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

  return { totalHoras: Math.round(totalMinutos / 60), generos };
}

// "Atividade de amigos": o que as pessoas que você segue fizeram, da mais nova para a mais velha.
// Lê o histórico (Activity), não o estado atual da biblioteca. Só atividades públicas,
// de quem não desligou "Mostrar minha atividade" (vale também para as antigas).
export async function buscarAtividadeDeQuemSegue(
  userId: string,
  quantidade = 8,
) {
  return prisma.activity.findMany({
    where: {
      isPublic: true,
      actor: {
        activityPublic: true,
        followers: { some: { followerId: userId, status: "ACCEPTED" } },
      },
    },
    orderBy: { createdAt: "desc" },
    take: quantidade,
    select: {
      id: true,
      type: true,
      status: true,
      rating: true,
      createdAt: true,
      actor: {
        select: { name: true, username: true, image: true, bordaDoAvatar: true },
      },
      game: { select: { title: true, slug: true } },
      target: { select: { name: true, username: true } },
    },
  });
}
