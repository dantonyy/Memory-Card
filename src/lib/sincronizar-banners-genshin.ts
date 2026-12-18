// Atualiza a tabela gacha_banners com os banners do Genshin. A fonte é o paimon.moe
// (projeto da comunidade, licença MIT, não oficial): o site mantém à mão um arquivo
// com as datas e os destaques de cada banner. O nosso site só lê a cópia no banco.
import JSON5 from "json5";
import { chaveDoNome } from "./gacha-regras";
import { prisma } from "./prisma";

const BASE = "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/src/data";
const ARQUIVO = `${BASE}/banners.js`;
// Quando duas pessoas dividem a fase (dois banners de personagem ao mesmo tempo),
// o arquivo principal lista só o primeiro e o par completo fica neste outro arquivo
const ARQUIVO_DOS_PARES = `${BASE}/bannersDual.js`;

// Tipos de banner do Genshin: 301 = personagem, 302 = arma, 500 = crônica (nela a
// pessoa escolhe entre os 5★ em destaque; os 4★ são dezenas, então não guardamos)
const GRUPOS = [
  { grupo: "characters", tipo: "301", itemType: "Character" },
  { grupo: "weapons", tipo: "302", itemType: "Weapon" },
  { grupo: "chronicled", tipo: "500", itemType: null },
] as const;

export type ResultadoDosBannersGenshin = {
  novos: number;
  atualizados: number;
  itensNovos: number;
};

type Banner = {
  bannerId: string;
  bannerType: string;
  featuredItemId: string;
  featuredFourIds: string[];
  name: string;
  version: string;
  startsAt: Date;
  endsAt: Date;
};

type ItemNovo = { nameKey: string; name: string; itemType: string; rarity: number };

const APELIDO = /^[a-z0-9_'-]{1,80}$/i;
const DATA = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

// O arquivo dá a hora do servidor sem fuso. Tratamos como UTC: no site só o dia importa.
function lerData(texto: unknown): Date | null {
  if (typeof texto !== "string" || !DATA.test(texto)) return null;
  const d = new Date(`${texto.replace(" ", "T")}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function lerApelidos(valor: unknown): string[] | null {
  if (valor === undefined) return [];
  if (!Array.isArray(valor)) return null;
  if (!valor.every((v) => typeof v === "string" && APELIDO.test(v))) return null;
  return valor as string[];
}

// "torrents_of_spring" -> "Torrents of Spring" (só para itens que ainda não temos)
function nomeDoApelido(apelido: string): string {
  const pequenas = new Set(["of", "the", "in", "a", "to", "and", "for"]);
  return apelido
    .split(/[_-]+/)
    .filter(Boolean)
    .map((p, i) =>
      i > 0 && pequenas.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1),
    )
    .join(" ");
}

// Os arquivos são JavaScript: lemos só o objeto, sem executar nada do código deles
async function lerArquivo(url: string, nome: string): Promise<Record<string, unknown>> {
  const resposta = await fetch(url, {
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!resposta.ok) throw new Error(`Banners Genshin: HTTP ${resposta.status}`);
  const texto = await resposta.text();
  const marca = texto.indexOf(`export const ${nome}`);
  const igual = marca === -1 ? -1 : texto.indexOf("=", marca);
  if (igual === -1) throw new Error("Banners Genshin: o arquivo mudou de formato");
  try {
    return JSON5.parse(texto.slice(igual + 1).trim().replace(/;\s*$/, ""));
  } catch {
    throw new Error("Banners Genshin: não consegui ler o arquivo");
  }
}

export async function sincronizarBannersGenshin(): Promise<ResultadoDosBannersGenshin> {
  const dados = await lerArquivo(ARQUIVO, "banners");
  // Se o arquivo dos pares falhar, seguimos só com o principal (e avisamos no log)
  let pares: unknown[] = [];
  try {
    const dual = await lerArquivo(ARQUIVO_DOS_PARES, "bannersDual");
    pares = Object.values(dual).flatMap((par) => (Array.isArray(par) ? par : []));
  } catch (erro) {
    console.warn("Banners Genshin: arquivo dos pares indisponível", erro);
  }
  dados.characters = [
    ...(Array.isArray(dados.characters) ? dados.characters : []),
    ...pares,
  ];

  const banners = new Map<string, Banner>();
  const itensDosBanners = new Map<string, ItemNovo>();

  for (const { grupo, tipo, itemType } of GRUPOS) {
    const lista = dados[grupo];
    if (!Array.isArray(lista)) continue;
    for (const bruto of lista) {
      if (typeof bruto !== "object" || bruto === null) continue;
      const b = bruto as Record<string, unknown>;
      const inicio = lerData(b.start);
      const fim = lerData(b.end);
      const destaques = lerApelidos(b.featured);
      const raros = lerApelidos(b.featuredRare);
      if (!inicio || !fim || !destaques || !raros || destaques.length === 0) continue;

      const chaves = destaques.map((a) => chaveDoNome(a));
      if (chaves.some((c) => c === "")) continue;
      // O destaque do banner é o item cujo nome está em shortName; senão, o primeiro
      const curto = typeof b.shortName === "string" ? chaveDoNome(b.shortName) : "";
      const proprio = chaves.includes(curto) ? curto : chaves[0];
      const bannerId = `${tipo}-${inicio.toISOString().slice(0, 10).replace(/-/g, "")}-${proprio}`;

      banners.set(bannerId, {
        bannerId,
        bannerType: tipo,
        featuredItemId: proprio,
        featuredFourIds: [
          // Na arma os dois 5★ valem no mesmo banner; no personagem o outro 5★
          // tem banner próprio e não entra aqui
          ...(tipo === "301" ? [] : chaves.filter((c) => c !== proprio)),
          ...(tipo === "500" ? [] : raros.map((a) => chaveDoNome(a)).filter(Boolean)),
        ],
        name: typeof b.name === "string" ? b.name.slice(0, 200) : "",
        version: typeof b.version === "string" ? b.version.slice(0, 20) : "",
        startsAt: inicio,
        endsAt: fim,
      });

      // Os itens de crônica podem ser personagem ou arma: deixamos para o catálogo
      if (itemType) {
        destaques.forEach((a) =>
          itensDosBanners.set(chaveDoNome(a), {
            nameKey: chaveDoNome(a),
            name: nomeDoApelido(a),
            itemType,
            rarity: 5,
          }),
        );
        for (const a of raros) {
          const chave = chaveDoNome(a);
          if (!itensDosBanners.has(chave)) {
            itensDosBanners.set(chave, {
              nameKey: chave,
              name: nomeDoApelido(a),
              itemType,
              rarity: 4,
            });
          }
        }
      }
    }
  }
  if (banners.size === 0) throw new Error("Banners Genshin: nenhum banner lido");

  const existentes = await prisma.gachaBanner.findMany({
    where: { game: "GENSHIN" },
    select: {
      bannerId: true,
      manual: true,
      featuredItemId: true,
      featuredFourIds: true,
      name: true,
      version: true,
      startsAt: true,
      endsAt: true,
    },
  });
  const assinatura = (b: {
    featuredItemId: string;
    featuredFourIds: string[] | null;
    name: string | null;
    version: string | null;
    startsAt: Date | null;
    endsAt: Date | null;
  }) =>
    [
      b.featuredItemId,
      (b.featuredFourIds ?? []).join(","),
      b.name,
      b.version,
      b.startsAt?.getTime(),
      b.endsAt?.getTime(),
    ].join("|");
  const antes = new Map(existentes.map((b) => [b.bannerId, assinatura(b)]));
  // Banner editado na mão (na /admin): a sincronização não mexe mais nele
  const naMao = new Set(existentes.filter((b) => b.manual).map((b) => b.bannerId));

  const todos = [...banners.values()];
  const novos = todos.filter((b) => !antes.has(b.bannerId));
  const mudaram = todos.filter((b) => {
    const atual = antes.get(b.bannerId);
    return (
      atual !== undefined && !naMao.has(b.bannerId) && atual !== assinatura(b)
    );
  });

  if (novos.length > 0) {
    // Os novos entram como rascunho: só aparecem no site quando publicados na /admin
    await prisma.gachaBanner.createMany({
      data: novos.map((b) => ({
        game: "GENSHIN" as const,
        rascunho: true,
        ...b,
      })),
      skipDuplicates: true,
    });
  }
  for (const banner of mudaram) {
    await prisma.gachaBanner.updateMany({
      where: { game: "GENSHIN", bannerId: banner.bannerId },
      data: banner,
    });
  }

  // Itens que aparecem num banner mas ainda não estão no catálogo (ícone vem depois)
  const jaTemos = new Set(
    (
      await prisma.gachaItem.findMany({
        where: { game: "GENSHIN", nameKey: { in: [...itensDosBanners.keys()] } },
        select: { nameKey: true },
      })
    ).map((i) => i.nameKey),
  );
  const faltam = [...itensDosBanners.values()].filter((i) => !jaTemos.has(i.nameKey));
  if (faltam.length > 0) {
    await prisma.gachaItem.createMany({
      data: faltam.map((i) => ({ game: "GENSHIN" as const, ...i })),
      skipDuplicates: true,
    });
  }

  return {
    novos: novos.length,
    atualizados: mudaram.length,
    itensNovos: faltam.length,
  };
}
