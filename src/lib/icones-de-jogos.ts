import { after } from "next/server";
import type { GachaGame } from "../generated/prisma/client";
import { prisma } from "./prisma";

// Ícones que as pessoas podem usar nas publicações do fórum.
//
// Cada jogo pode ter vários "provedores": funções que devolvem uma lista de ícones.
//  - Provedor do jogo (gachas): personagens e armas, copiados do nosso catálogo.
//  - Qualquer jogo da Steam: ícones das conquistas (Steam) e logo/ícone (SteamGridDB).
// Jogo sem nenhum provedor fica sem ícones (e sem seletor no fórum).

export type IconeDeJogo = {
  kind: string;
  key: string;
  name: string;
  imageUrl: string;
  rarity: number | null;
};

type JogoParaIcones = {
  id: number;
  slug: string;
  title: string;
  steamAppId: number | null;
};

type Provedor = {
  source: string;
  buscar: (jogo: JogoParaIcones) => Promise<IconeDeJogo[]>;
};

// --- Imagens: só hospedagens liberadas em next.config.ts (images.remotePatterns) ---

function urlPermitida(texto: string | undefined): string | null {
  if (!texto) return null;
  try {
    const url = new URL(texto);
    // A Steam ainda devolve alguns endereços antigos em http
    if (url.protocol === "http:") url.protocol = "https:";
    const host = url.hostname;
    const ok =
      url.protocol === "https:" &&
      (host.endsWith(".steamstatic.com") ||
        host === "steamcdn-a.akamaihd.net" ||
        host === "media.steampowered.com" ||
        host.endsWith(".steamgriddb.com"));
    return ok ? url.toString() : null;
  } catch {
    return null;
  }
}

// --- Gachas: copiados do catálogo (gacha_items) ---

const CDN_DA_ENKA = "https://enka.network";

function provedorDeGacha(jogo: GachaGame): Provedor {
  return {
    source: "gacha-catalogo",
    buscar: async () => {
      const itens = await prisma.gachaItem.findMany({
        where: { game: jogo, iconPath: { not: null } },
        select: {
          nameKey: true,
          name: true,
          itemType: true,
          rarity: true,
          iconPath: true,
        },
      });
      return itens.flatMap((item) => {
        if (!item.iconPath) return [];
        return [
          {
            kind: item.itemType === "Character" ? "Character" : "Weapon",
            key: item.nameKey,
            name: item.name,
            imageUrl: item.iconPath.startsWith("https://")
              ? item.iconPath
              : `${CDN_DA_ENKA}${item.iconPath}`,
            rarity: item.rarity,
          },
        ];
      });
    },
  };
}

// --- Steam: ícones das conquistas do jogo ---

const MAX_CONQUISTAS = 200;

const provedorDeConquistas: Provedor = {
  source: "steam-conquistas",
  buscar: async (jogo) => {
    if (!jogo.steamAppId) return [];
    const chave = process.env.STEAM_API_KEY;
    if (!chave) throw new Error("Sem STEAM_API_KEY");

    const url = new URL(
      "https://api.steampowered.com/ISteamUserStats/GetSchemaForGame/v2/",
    );
    url.searchParams.set("key", chave);
    url.searchParams.set("appid", String(jogo.steamAppId));
    url.searchParams.set("l", "english");

    // Sem mostrar o erro: a URL leva a chave
    const resposta = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!resposta?.ok) throw new Error("A Steam não respondeu");

    const dados = (await resposta.json()) as {
      game?: {
        availableGameStats?: {
          achievements?: { name?: string; displayName?: string; icon?: string }[];
        };
      };
    };
    const lista = dados.game?.availableGameStats?.achievements ?? [];
    return lista.slice(0, MAX_CONQUISTAS).flatMap((c) => {
      const imageUrl = urlPermitida(c.icon);
      if (!c.name || !imageUrl) return [];
      return [
        {
          kind: "Achievement",
          key: `conquista:${c.name}`,
          name: c.displayName || c.name,
          imageUrl,
          rarity: null,
        },
      ];
    });
  },
};

// --- SteamGridDB: ícones e logos do jogo (enviados pela comunidade do site) ---

const MAX_POR_TIPO_DA_SGDB = 4;

async function buscarNaSgdb(
  tipo: "icons" | "logos",
  jogo: JogoParaIcones,
  chave: string,
): Promise<IconeDeJogo[]> {
  const url = new URL(
    `https://www.steamgriddb.com/api/v2/${tipo}/steam/${jogo.steamAppId}`,
  );
  url.searchParams.set("nsfw", "false");
  url.searchParams.set("humor", "false");

  const resposta = await fetch(url, {
    headers: { Authorization: `Bearer ${chave}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  // 404: o site não conhece o jogo. Não é falha.
  if (resposta?.status === 404) return [];
  if (!resposta?.ok) throw new Error("A SteamGridDB não respondeu");

  const dados = (await resposta.json()) as {
    data?: { id?: number; url?: string }[];
  };
  const rotulo = tipo === "icons" ? "icon" : "logo";
  return (dados.data ?? []).flatMap((item) => {
    const imageUrl = urlPermitida(item.url);
    if (typeof item.id !== "number" || !imageUrl) return [];
    return [
      {
        kind: tipo === "icons" ? "Icon" : "Logo",
        key: `sgdb:${rotulo}:${item.id}`,
        name: `${jogo.title} – ${rotulo}`,
        imageUrl,
        rarity: null,
      },
    ];
  }).slice(0, MAX_POR_TIPO_DA_SGDB);
}

const provedorDaSgdb: Provedor = {
  source: "steamgriddb",
  buscar: async (jogo) => {
    if (!jogo.steamAppId) return [];
    const chave = process.env.STEAMGRIDDB_API_KEY;
    if (!chave) throw new Error("Sem STEAMGRIDDB_API_KEY");
    const [icones, logos] = await Promise.all([
      buscarNaSgdb("icons", jogo, chave),
      buscarNaSgdb("logos", jogo, chave),
    ]);
    return [...icones, ...logos];
  },
};

// slug do jogo no nosso catálogo -> provedor próprio dele
const PROVEDORES_DO_JOGO: Record<string, Provedor> = {
  "genshin-impact": provedorDeGacha("GENSHIN"),
  "honkai-star-rail": provedorDeGacha("HSR"),
  "zenless-zone-zero": provedorDeGacha("ZZZ"),
  "wuthering-waves": provedorDeGacha("WUWA"),
};

export const JOGOS_COM_ICONES = Object.keys(PROVEDORES_DO_JOGO);

function provedoresDoJogo(jogo: JogoParaIcones): Provedor[] {
  const lista: Provedor[] = [];
  const proprio = PROVEDORES_DO_JOGO[jogo.slug];
  if (proprio) lista.push(proprio);
  if (jogo.steamAppId) lista.push(provedorDeConquistas, provedorDaSgdb);
  return lista;
}

// Busca e grava os ícones de um jogo. Com `refazer`, também atualiza os que já existem;
// sem ele, jogo já sincronizado é pulado (é o que roda a cada entrada na biblioteca).
// Se algum provedor falhar (sem chave, fora do ar), o jogo NÃO é marcado como
// sincronizado: a rotina diária tenta de novo.
export async function sincronizarIconesDoJogo(
  gameId: number,
  refazer = false,
): Promise<{ novos: number; atualizados: number } | null> {
  const jogo = await prisma.game.findUnique({
    where: { id: gameId },
    select: {
      id: true,
      slug: true,
      title: true,
      steamAppId: true,
      iconsSyncedAt: true,
    },
  });
  if (!jogo) return null;
  const provedores = provedoresDoJogo(jogo);
  if (provedores.length === 0) return null;
  if (!refazer && jogo.iconsSyncedAt) return { novos: 0, atualizados: 0 };

  const resultados = await Promise.allSettled(
    provedores.map(async (provedor) => ({
      source: provedor.source,
      icones: await provedor.buscar(jogo),
    })),
  );
  const achados = resultados.flatMap((r) =>
    r.status === "fulfilled"
      ? r.value.icones.map((icone) => ({ ...icone, source: r.value.source }))
      : [],
  );
  const completo = resultados.every((r) => r.status === "fulfilled");

  const existentes = await prisma.gameIcon.findMany({
    where: { gameId },
    select: { key: true, imageUrl: true, name: true },
  });
  const porChave = new Map(existentes.map((e) => [e.key, e]));

  const novos = achados.filter((i) => !porChave.has(i.key));
  if (novos.length > 0) {
    await prisma.gameIcon.createMany({
      data: novos.map((i) => ({ ...i, gameId })),
      skipDuplicates: true,
    });
  }

  let atualizados = 0;
  if (refazer) {
    for (const i of achados) {
      const atual = porChave.get(i.key);
      if (atual && (atual.imageUrl !== i.imageUrl || atual.name !== i.name)) {
        await prisma.gameIcon.update({
          where: { gameId_key: { gameId, key: i.key } },
          data: { imageUrl: i.imageUrl, name: i.name, rarity: i.rarity },
        });
        atualizados++;
      }
    }
  }

  if (completo) {
    await prisma.game.update({
      where: { id: gameId },
      data: { iconsSyncedAt: new Date() },
    });
  }
  return { novos: novos.length, atualizados };
}

// Jogos que podem ter ícones (têm provedor próprio ou número na Steam)
const PODE_TER_ICONES = {
  OR: [{ slug: { in: JOGOS_COM_ICONES } }, { steamAppId: { not: null } }],
};

// Chame quando jogos entram na biblioteca de alguém (de qualquer jeito: pelo site, pela
// Steam...). Busca os ícones dos que ainda não foram sincronizados, sem atrasar a
// resposta. Se não der tempo, a rotina diária completa.
const MAX_EM_SEGUNDO_PLANO = 30;

export function sincronizarIconesEmSegundoPlano(gameIds: number[]) {
  if (gameIds.length === 0) return;
  const tarefa = async () => {
    const jogos = await prisma.game.findMany({
      where: {
        id: { in: [...new Set(gameIds)] },
        iconsSyncedAt: null,
        ...PODE_TER_ICONES,
      },
      select: { id: true },
      take: MAX_EM_SEGUNDO_PLANO,
    });
    for (const jogo of jogos) {
      await sincronizarIconesDoJogo(jogo.id).catch(() => {});
    }
  };
  try {
    after(tarefa);
  } catch {
    // Fora de uma requisição (um script, por exemplo): roda e não espera
    void tarefa().catch(() => {});
  }
}

// Quantos jogos novos a rotina diária completa por vez (cabe no tempo da função)
const MAX_PENDENTES_POR_EXECUCAO = 20;

// Rotina diária (e script): atualiza os jogos com provedor próprio (o catálogo pode ter
// itens novos) e completa os jogos de bibliotecas que ainda não foram sincronizados.
export async function sincronizarIconesDeTodos(refazer = false) {
  const resultado: Record<string, { novos: number; atualizados: number } | null> = {};

  const proprios = await prisma.game.findMany({
    where: { slug: { in: JOGOS_COM_ICONES }, libraryEntries: { some: {} } },
    select: { id: true, slug: true },
  });
  for (const j of proprios) {
    resultado[j.slug] = await sincronizarIconesDoJogo(j.id, refazer).catch(() => null);
  }

  const pendentes = await prisma.game.findMany({
    where: {
      slug: { notIn: JOGOS_COM_ICONES },
      steamAppId: { not: null },
      iconsSyncedAt: null,
      libraryEntries: { some: {} },
    },
    select: { id: true, slug: true },
    take: MAX_PENDENTES_POR_EXECUCAO,
  });
  for (const j of pendentes) {
    resultado[j.slug] = await sincronizarIconesDoJogo(j.id).catch(() => null);
  }
  return resultado;
}
