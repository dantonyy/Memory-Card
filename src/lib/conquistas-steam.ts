import { prisma } from "./prisma";

// Quantos jogos cada importação consulta (a Steam só responde um jogo por vez)
const LIMITE_POR_VEZ = 200;
const EM_PARALELO = 8;

type Consulta =
  | { tipo: "ok"; feitas: number; total: number }
  | { tipo: "privado" }
  | { tipo: "falha" };

async function consultarJogo(
  chave: string,
  steamId: string,
  appid: number,
): Promise<Consulta> {
  const url = new URL(
    "https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v1/",
  );
  url.searchParams.set("key", chave);
  url.searchParams.set("steamid", steamId);
  url.searchParams.set("appid", String(appid));

  try {
    const resposta = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    // 403 = a Steam não deixa ver os detalhes dos jogos dessa pessoa
    if (resposta.status === 403) return { tipo: "privado" };

    const dados = (await resposta.json()) as {
      playerstats?: {
        success?: boolean;
        error?: string;
        achievements?: { achieved?: number }[];
      };
    };
    const stats = dados.playerstats;

    // Jogo sem conquistas: a Steam responde com erro "Requested app has no stats"
    if (stats?.error?.includes("no stats")) {
      return { tipo: "ok", feitas: 0, total: 0 };
    }
    if (!resposta.ok || !stats?.success) return { tipo: "falha" };

    const lista = stats.achievements ?? [];
    return {
      tipo: "ok",
      feitas: lista.filter((conquista) => conquista.achieved === 1).length,
      total: lista.length,
    };
  } catch {
    // Sem mostrar o erro: a URL leva a chave
    return { tipo: "falha" };
  }
}

export interface ResultadoConquistas {
  atualizados: number;
  privado: boolean;
}

// Atualiza as conquistas dos jogos com horas na Steam, começando pelos que
// nunca foram consultados e depois pelos consultados há mais tempo.
export async function sincronizarConquistas(
  userId: string,
  steamId: string,
): Promise<ResultadoConquistas> {
  const chave = process.env.STEAM_API_KEY;
  if (!chave) return { atualizados: 0, privado: false };

  const entradas = await prisma.libraryEntry.findMany({
    where: {
      userId,
      verifiedMinutes: { gt: 0 },
      game: { steamAppId: { not: null } },
    },
    select: {
      id: true,
      updatedAt: true,
      game: { select: { steamAppId: true } },
    },
    orderBy: [
      { achievementsSyncedAt: { sort: "asc", nulls: "first" } },
      { verifiedMinutes: "desc" },
    ],
    take: LIMITE_POR_VEZ,
  });

  let atualizados = 0;
  for (let i = 0; i < entradas.length; i += EM_PARALELO) {
    const grupo = entradas.slice(i, i + EM_PARALELO);
    const consultas = await Promise.all(
      grupo.map((entrada) =>
        consultarJogo(chave, steamId, entrada.game.steamAppId!),
      ),
    );

    const gravacoes = consultas.flatMap((consulta, posicao) => {
      if (consulta.tipo !== "ok") return [];
      const entrada = grupo[posicao];
      return prisma.libraryEntry.update({
        where: { id: entrada.id },
        data: {
          achievementsUnlocked: consulta.feitas,
          achievementsTotal: consulta.total,
          achievementsSyncedAt: new Date(),
          // Mantém a data: consultar conquistas não é uma mudança da pessoa
          updatedAt: entrada.updatedAt,
        },
      });
    });
    await prisma.$transaction(gravacoes);
    atualizados += gravacoes.length;

    if (consultas.some((consulta) => consulta.tipo === "privado")) {
      return { atualizados, privado: true };
    }
  }

  return { atualizados, privado: false };
}
