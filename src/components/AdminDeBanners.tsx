import { notFound } from "next/navigation";
import { ehAdmin } from "@/lib/admin";
import {
  tipoDoCodigo,
  type BannerDaTela,
  type ItemDoCatalogo,
  type JogoDoBanner,
} from "@/lib/banners-admin";
import { prisma } from "@/lib/prisma";
import { GerenciadorDeBanners } from "./GerenciadorDeBanners";

// Lê o banco e entrega tudo pronto para a tela (que é interativa)
export async function AdminDeBanners() {
  if (!(await ehAdmin())) notFound();
  const jogos = ["GENSHIN", "HSR"] as const;
  const limite = new Date(Date.now() - 14 * 86_400_000);

  const [rascunhos, publicados, itens] = await Promise.all([
    prisma.gachaBanner.findMany({
      where: { game: { in: [...jogos] }, rascunho: true },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      take: 200,
    }),
    prisma.gachaBanner.findMany({
      where: {
        game: { in: [...jogos] },
        rascunho: false,
        endsAt: { gte: limite },
      },
      orderBy: [{ startsAt: "desc" }, { id: "asc" }],
      take: 60,
    }),
    prisma.gachaItem.findMany({
      where: { game: { in: [...jogos] }, rarity: { in: [4, 5] } },
      select: {
        game: true,
        nameKey: true,
        itemId: true,
        name: true,
        rarity: true,
        itemType: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  // Genshin acha o item pelo nameKey; Honkai, pelo itemId
  const catalogo: ItemDoCatalogo[] = itens.flatMap((i) => {
    const chave = i.game === "HSR" ? i.itemId : i.nameKey;
    if (!chave) return [];
    return [
      {
        jogo: i.game as JogoDoBanner,
        chave,
        nome: i.name,
        raridade: i.rarity,
        personagem: i.itemType === "Character",
      },
    ];
  });
  const nomes = new Map(catalogo.map((i) => [`${i.jogo}:${i.chave}`, i.nome]));

  function paraTela(b: (typeof rascunhos)[number]): BannerDaTela | null {
    if (!b.startsAt || !b.endsAt) return null;
    const jogo = b.game as JogoDoBanner;
    const nomeDe = (chave: string) => nomes.get(`${jogo}:${chave}`) ?? chave;
    const extras = b.featuredFourIds ?? [];
    return {
      id: b.id,
      jogo,
      tipo: tipoDoCodigo(jogo, b.bannerType),
      nome: b.name,
      versao: b.version,
      inicio: b.startsAt.toISOString(),
      fim: b.endsAt.toISOString(),
      destaque: b.featuredItemId,
      destaqueNome: nomeDe(b.featuredItemId),
      extras,
      extrasNomes: extras.map(nomeDe),
      rascunho: b.rascunho,
      manual: b.manual,
    };
  }

  return (
    <GerenciadorDeBanners
      rascunhos={rascunhos.flatMap((b) => paraTela(b) ?? [])}
      publicados={publicados.flatMap((b) => paraTela(b) ?? [])}
      catalogo={catalogo}
    />
  );
}
