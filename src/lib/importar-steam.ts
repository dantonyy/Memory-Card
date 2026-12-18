import {
  sincronizarConquistas,
  type ResultadoConquistas,
} from "./conquistas-steam";
import { sincronizarIconesEmSegundoPlano } from "./icones-de-jogos";
import { prisma } from "./prisma";

interface JogoDaSteam {
  appid?: number;
  playtime_forever?: number; // em minutos
}

export type ResultadoImportacao =
  | {
      ok: true;
      total: number;
      importados: number;
      atualizados: number;
      semCatalogo: number;
      conquistas: ResultadoConquistas;
    }
  | { ok: false; erro: "sem-steam" | "privado" | "falha" };

interface NovaEntrada {
  userId: string;
  gameId: number;
  status: "SHELVED";
  minutesPlayed: number;
  verifiedMinutes: number;
  playtimeSource: "STEAM" | "MANUAL";
  statusChangedAt: Date;
}

// null = a consulta falhou; lista vazia = nenhum jogo visível (perfil privado)
async function buscarJogosDaSteam(
  steamId: string,
): Promise<JogoDaSteam[] | null> {
  const chave = process.env.STEAM_API_KEY;
  if (!chave) return null;

  const url = new URL(
    "https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/",
  );
  url.searchParams.set("key", chave);
  url.searchParams.set("steamid", steamId);
  url.searchParams.set("include_played_free_games", "true");

  try {
    const resposta = await fetch(url, { cache: "no-store" });
    if (!resposta.ok) return null;

    const dados = (await resposta.json()) as {
      response?: { games?: JogoDaSteam[] };
    };
    return dados.response?.games ?? [];
  } catch {
    // Sem mostrar o erro: a URL leva a chave
    return null;
  }
}

export async function importarBibliotecaSteam(
  userId: string,
): Promise<ResultadoImportacao> {
  const conta = await prisma.externalAccount.findUnique({
    where: { userId_provider: { userId, provider: "STEAM" } },
    select: { externalId: true },
  });
  if (!conta) return { ok: false, erro: "sem-steam" };

  const lista = await buscarJogosDaSteam(conta.externalId);
  if (lista === null) return { ok: false, erro: "falha" };

  const jogos = lista.filter(
    (jogo): jogo is { appid: number; playtime_forever?: number } =>
      Number.isInteger(jogo.appid),
  );
  if (jogos.length === 0) return { ok: false, erro: "privado" };

  // Quais desses jogos existem no nosso catálogo (AppID da Steam -> id do jogo)
  const catalogo = await prisma.game.findMany({
    where: { steamAppId: { in: jogos.map((jogo) => jogo.appid) } },
    select: { id: true, steamAppId: true },
  });
  const idPorAppId = new Map<number, number>();
  for (const jogo of catalogo) {
    if (jogo.steamAppId !== null) idPorAppId.set(jogo.steamAppId, jogo.id);
  }

  // O que a pessoa já tem na biblioteca desses jogos
  const existentes = await prisma.libraryEntry.findMany({
    where: { userId, gameId: { in: [...idPorAppId.values()] } },
    select: {
      id: true,
      gameId: true,
      minutesPlayed: true,
      playtimeSource: true,
      verifiedMinutes: true,
    },
  });
  const entradaPorJogo = new Map(
    existentes.map((entrada) => [entrada.gameId, entrada]),
  );

  // Jogos que a pessoa removeu de propósito não voltam
  const pessoa = await prisma.user.findUnique({
    where: { id: userId },
    select: { removedGameIds: true },
  });
  const removidos = new Set(pessoa?.removedGameIds);

  const agora = new Date();
  const novos: NovaEntrada[] = [];
  const atualizacoes: {
    id: number;
    verificados: number;
    // Só quando o número mostrado também muda
    exibidos?: number;
  }[] = [];
  let semCatalogo = 0;

  for (const jogo of jogos) {
    const gameId = idPorAppId.get(jogo.appid);
    if (gameId === undefined) {
      semCatalogo++;
      continue;
    }

    const minutos = Math.max(0, Math.trunc(jogo.playtime_forever ?? 0));
    const atual = entradaPorJogo.get(gameId);

    if (!atual) {
      if (removidos.has(gameId)) continue;
      novos.push({
        userId,
        gameId,
        status: "SHELVED",
        minutesPlayed: minutos,
        verifiedMinutes: minutos,
        playtimeSource: minutos > 0 ? "STEAM" : "MANUAL",
        statusChangedAt: agora,
      });
      continue;
    }

    // Horas digitadas à mão nunca são sobrescritas,
    // mas as verificadas acompanham a Steam sempre
    const mudaExibidas =
      (atual.playtimeSource === "STEAM" || atual.minutesPlayed === 0) &&
      minutos !== atual.minutesPlayed;
    if (mudaExibidas || minutos !== atual.verifiedMinutes) {
      atualizacoes.push({
        id: atual.id,
        verificados: minutos,
        exibidos: mudaExibidas ? minutos : undefined,
      });
    }
  }

  await prisma.libraryEntry.createMany({ data: novos, skipDuplicates: true });
  // Jogos novos na biblioteca: busca os ícones dos que têm (se ainda não tiverem)
  sincronizarIconesEmSegundoPlano(novos.map((n) => n.gameId));

  for (let i = 0; i < atualizacoes.length; i += 500) {
    await prisma.$transaction(
      atualizacoes.slice(i, i + 500).map((item) =>
        prisma.libraryEntry.update({
          where: { id: item.id },
          data: {
            verifiedMinutes: item.verificados,
            ...(item.exibidos !== undefined && {
              minutesPlayed: item.exibidos,
              playtimeSource: "STEAM",
              playtimeIsEstimate: false,
            }),
          },
        }),
      ),
    );
  }

  await prisma.externalAccount.update({
    where: { userId_provider: { userId, provider: "STEAM" } },
    data: { lastSyncedAt: new Date() },
  });

  // Se as conquistas falharem, a importação das horas continua valendo
  const conquistas = await sincronizarConquistas(userId, conta.externalId).catch(
    () => ({ atualizados: 0, privado: false }),
  );

  return {
    ok: true,
    total: jogos.length,
    importados: novos.length,
    atualizados: atualizacoes.length,
    semCatalogo,
    conquistas,
  };
}
