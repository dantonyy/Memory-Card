import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { RetratoDoBanner } from "./RetratoDoBanner";

const NOMES: Record<string, string> = {
  HSR: "Honkai: Star Rail",
  GENSHIN: "Genshin Impact",
};

// Cor do brilho de cada gacha (classes inteiras, para o Tailwind enxergar)
const TINTA: Record<string, string> = {
  HSR: "from-violet-500/30",
  GENSHIN: "from-sky-400/25",
};

// "Banners no ar" (canvas Aurora): um cartão de vidro por gacha, com o rosto do primeiro
// personagem em destaque, o nome com a versão e quantos dias faltam para terminar.
export async function BannersNoAr() {
  // A hora atual só vale depois de ler algo do pedido (Cache Components)
  await connection();
  const t = await getTranslations("Inicio");
  const agora = new Date();

  const banners = await prisma.gachaBanner
    .findMany({
      where: {
        game: { in: ["HSR", "GENSHIN"] },
        rascunho: false,
        bannerType: { in: ["11", "21", "301"] },
        startsAt: { lte: agora },
        endsAt: { gt: agora },
      },
      orderBy: [{ game: "asc" }, { startsAt: "asc" }],
    })
    .catch(() => []);
  if (banners.length === 0) return null;

  const jogos = [...new Set(banners.map((b) => b.game))];

  // Os personagens em destaque de todos os banners (HSR acha pelo id; Genshin, pela chave do nome)
  const itens = await prisma.gachaItem
    .findMany({
      where: {
        OR: banners.map((b) =>
          b.game === "HSR"
            ? { game: b.game, itemId: b.featuredItemId }
            : { game: b.game, nameKey: b.featuredItemId },
        ),
      },
      select: { game: true, itemId: true, nameKey: true, name: true, iconPath: true },
    })
    .catch(() => []);

  return (
    <section aria-labelledby="banners-titulo" className="flex min-w-0 flex-col gap-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="banners-titulo" className="font-display text-[22px]">
          {t("bannersNoAr")}
        </h2>
        <Link
          href="/banners"
          className="shrink-0 text-[13px] font-semibold text-primaria-clara hover:underline"
        >
          {t("verTodosBanners")}
        </Link>
      </div>

      <ul className="flex flex-col gap-3 xl:flex-row">
        {jogos.map((jogo) => {
          const lista = banners.filter((b) => b.game === jogo);
          const fim = Math.min(...lista.map((b) => b.endsAt?.getTime() ?? Infinity));
          const dias = Math.max(0, Math.ceil((fim - agora.getTime()) / 86_400_000));
          const personagens = lista.map((b) => {
            const item = itens.find(
              (i) => i.game === jogo && (jogo === "HSR" ? i.itemId : i.nameKey) === b.featuredItemId,
            );
            return { id: b.bannerId, nome: item?.name ?? b.name, iconPath: item?.iconPath ?? null };
          });
          const n = personagens.length;
          return (
            <li
              key={jogo}
              // Largura proporcional ao número de rostos (só no computador largo)
              style={{ "--f": `${n} 1 ${n * 4 + 12}rem` } as React.CSSProperties}
              className="min-w-0 xl:[flex:var(--f)]"
            >
              <Link
                href={{ pathname: "/banners", query: { jogo } }}
                aria-label={`${NOMES[jogo] ?? jogo} ${lista[0].version}: ${personagens.map((p) => p.nome).join(", ")}`}
                className={`group vidro relative flex min-h-[112px] items-center overflow-hidden rounded-[20px] border border-luz bg-linear-to-br to-transparent hover:bg-cartao-2 ${TINTA[jogo] ?? "from-primaria/25"}`}
              >
                {/* Arte dos personagens: ocupa o lado direito e se dissolve para a esquerda */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 flex w-[64%]"
                  style={{
                    maskImage: "linear-gradient(to right, transparent, #000 45%)",
                    WebkitMaskImage: "linear-gradient(to right, transparent, #000 45%)",
                  }}
                >
                  {personagens.map((p) => (
                    <RetratoDoBanner key={p.id} jogo={jogo} nome={p.nome} iconPath={p.iconPath} />
                  ))}
                </span>

                <span className="relative flex min-w-0 flex-col gap-1.5 px-4 py-3.5">
                  <strong className="font-display text-[15px] leading-tight italic [text-shadow:0_1px_8px_rgba(0,0,0,.6)]">
                    {NOMES[jogo] ?? jogo} {lista[0].version}
                  </strong>
                  <span className="w-fit rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] font-bold">
                    {t("terminaEmDias", { dias })}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
