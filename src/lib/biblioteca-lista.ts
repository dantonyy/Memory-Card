import { prisma } from "./prisma";

// Tudo aqui é dado pessoal: sem 'use cache'.

// Ordem em que os filtros aparecem na tela
export const STATUS_DA_BIBLIOTECA = [
  "PLAYING",
  "PAUSED",
  "WANT_TO_PLAY",
  "COMPLETED",
  "DROPPED",
  "SHELVED",
] as const;

export type StatusDaBiblioteca = (typeof STATUS_DA_BIBLIOTECA)[number];

// Valida o que vem da URL: qualquer valor fora da lista vira "sem filtro"
export function lerStatus(
  valor: string | undefined,
): StatusDaBiblioteca | undefined {
  return STATUS_DA_BIBLIOTECA.find((status) => status === valor);
}

// Ordenações disponíveis (o nome vai na URL: ?ordem=az)
export const ORDENS = [
  "horas-desc",
  "horas-asc",
  "az",
  "za",
  "recentes",
  "lancamento",
  "nota",
] as const;

export type Ordem = (typeof ORDENS)[number];
export const ORDEM_PADRAO: Ordem = "horas-desc";

export function lerOrdem(valor: string | undefined): Ordem {
  return ORDENS.find((ordem) => ordem === valor) ?? ORDEM_PADRAO;
}

// Cada ordem termina em título A-Z para o desempate ficar estável.
// Jogos sem data de lançamento ou sem nota vão para o fim.
const ORDENACAO = {
  "horas-desc": [{ minutesPlayed: "desc" }, { game: { title: "asc" } }],
  "horas-asc": [{ minutesPlayed: "asc" }, { game: { title: "asc" } }],
  az: [{ game: { title: "asc" } }],
  za: [{ game: { title: "desc" } }],
  recentes: [{ statusChangedAt: "desc" }, { game: { title: "asc" } }],
  lancamento: [
    { game: { releasedAt: { sort: "desc", nulls: "last" } } },
    { game: { title: "asc" } },
  ],
  nota: [
    { game: { totalRating: { sort: "desc", nulls: "last" } } },
    { game: { title: "asc" } },
  ],
} as const;

// Quantos jogos a pessoa tem em cada status
export async function contarPorStatus(
  userId: string,
): Promise<Map<string, number>> {
  const grupos = await prisma.libraryEntry.groupBy({
    by: ["status"],
    where: { userId },
    _count: { _all: true },
  });
  return new Map(grupos.map((grupo) => [grupo.status, grupo._count._all]));
}

// Os jogos da biblioteca, na ordem pedida
export async function buscarBiblioteca(
  userId: string,
  status?: StatusDaBiblioteca,
  ordem: Ordem = ORDEM_PADRAO,
  // Parte do título do jogo (busca dentro da biblioteca)
  busca?: string,
) {
  return prisma.libraryEntry.findMany({
    where: {
      userId,
      ...(status ? { status } : {}),
      ...(busca
        ? { game: { title: { contains: busca, mode: "insensitive" as const } } }
        : {}),
    },
    orderBy: [...ORDENACAO[ordem]],
    select: {
      id: true,
      status: true,
      minutesPlayed: true,
      rating: true, // a nota da pessoa, de 0 a 100 (cada estrela vale 20)
      game: {
        select: { id: true, title: true, slug: true, coverImageId: true },
      },
    },
  });
}

// Total de minutos jogados na biblioteca inteira (para o número "jogadas")
export async function somarMinutos(userId: string): Promise<number> {
  const soma = await prisma.libraryEntry.aggregate({
    where: { userId },
    _sum: { minutesPlayed: true },
  });
  return soma._sum.minutesPlayed ?? 0;
}
