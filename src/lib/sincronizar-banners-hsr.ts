// Atualiza a tabela gacha_banners: qual era o 5★ em destaque de cada banner do
// Honkai. A fonte é um projeto da comunidade (não é oficial); o site só lê a
// cópia no banco, então continua funcionando se a fonte sair do ar.
import { prisma } from "./prisma";

const ARQUIVO =
  "https://raw.githubusercontent.com/sorrainee/hsr-warp-banner-history/main/index.min.json";

// Só os banners com 50/50: personagem, cone de luz e os de colaboração
const TIPOS_COM_DESTAQUE = ["11", "12", "21", "22"];

export type ResultadoDosBanners = { novos: number; atualizados: number };

type Banner = {
  bannerId: string;
  bannerType: string;
  featuredItemId: string;
  featuredFourIds: string[];
  name: string;
  version: string;
  startsAt: Date | null;
  endsAt: Date | null;
};

// Vem em segundos; 0 = sem data
function data(segundos: unknown): Date | null {
  return typeof segundos === "number" && segundos > 0
    ? new Date(segundos * 1000)
    : null;
}

// O arquivo é de fora: cada campo é conferido antes de ir para o banco
function lerBanner(bruto: unknown): Banner | null {
  if (typeof bruto !== "object" || bruto === null) return null;
  const b = bruto as Record<string, unknown>;
  if (typeof b.id !== "string" || !/^\d{1,10}$/.test(b.id)) return null;
  if (typeof b.gacha_type !== "string") return null;
  if (!TIPOS_COM_DESTAQUE.includes(b.gacha_type)) return null;
  if (typeof b.rateup !== "number" || !Number.isInteger(b.rateup)) return null;
  if (b.rateup <= 0) return null;

  return {
    bannerId: b.id,
    bannerType: b.gacha_type,
    featuredItemId: String(b.rateup),
    featuredFourIds: Array.isArray(b.rateup4)
      ? b.rateup4
          .filter((id): id is number => Number.isInteger(id) && id > 0)
          .map(String)
      : [],
    name: typeof b.desc === "string" ? b.desc.slice(0, 200) : "",
    version: typeof b.version === "string" ? b.version.slice(0, 20) : "",
    startsAt: data(b.start_time),
    endsAt: data(b.end_time),
  };
}

export async function sincronizarBannersHsr(): Promise<ResultadoDosBanners> {
  const resposta = await fetch(ARQUIVO, {
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!resposta.ok) throw new Error(`Banners: HTTP ${resposta.status}`);
  const corpo = (await resposta.json()) as { banners?: unknown };
  if (!Array.isArray(corpo.banners)) {
    throw new Error("Banners: o arquivo mudou de formato");
  }
  const banners = corpo.banners.flatMap((bruto) => lerBanner(bruto) ?? []);
  if (banners.length === 0) throw new Error("Banners: nenhum banner lido");

  const existentes = await prisma.gachaBanner.findMany({
    where: { game: "HSR" },
    select: {
      bannerId: true,
      manual: true,
      featuredItemId: true,
      featuredFourIds: true,
    },
  });
  // Resumo dos destaques de cada banner, para saber o que mudou
  const assinatura = (b: {
    featuredItemId: string;
    featuredFourIds: string[] | null;
  }) => [b.featuredItemId, ...(b.featuredFourIds ?? [])].join(",");
  const destaquePorId = new Map(
    existentes.map((b) => [b.bannerId, assinatura(b)]),
  );

  // Banner editado na mão (na /admin): a sincronização não mexe mais nele
  const naMao = new Set(existentes.filter((b) => b.manual).map((b) => b.bannerId));

  const novos = banners.filter((b) => !destaquePorId.has(b.bannerId));
  const mudaram = banners.filter((b) => {
    const atual = destaquePorId.get(b.bannerId);
    return (
      atual !== undefined && !naMao.has(b.bannerId) && atual !== assinatura(b)
    );
  });

  if (novos.length > 0) {
    await prisma.gachaBanner.createMany({
      // Os novos entram como rascunho: só aparecem no site quando publicados na /admin
      data: novos.map((b) => ({ game: "HSR" as const, rascunho: true, ...b })),
      skipDuplicates: true,
    });
  }
  for (const banner of mudaram) {
    await prisma.gachaBanner.updateMany({
      where: { game: "HSR", bannerId: banner.bannerId },
      data: banner,
    });
  }

  return { novos: novos.length, atualizados: mudaram.length };
}
