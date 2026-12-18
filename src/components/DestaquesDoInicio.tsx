import Image from "next/image";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  buscarEmAlta,
  buscarMaisAvaliados,
  buscarMaisJogadosNoSite,
  urlCapa,
} from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { CarrosselDoInicio, type SlideDoInicio } from "./CarrosselDoInicio";
import { IconeDoItem } from "./IconeDoItem";

// Cada gacha tem a sua cor de brilho (classes inteiras, para o Tailwind enxergar)
const GACHAS: Record<string, { nome: string; brilho: string; borda: string }> = {
  HSR: {
    nome: "Honkai: Star Rail",
    brilho: "from-violet-500/30",
    borda: "border-violet-400/40",
  },
  GENSHIN: {
    nome: "Genshin Impact",
    brilho: "from-sky-400/30",
    borda: "border-sky-300/40",
  },
};

type JogoDaLista = {
  id: number;
  title: string;
  slug: string;
  coverImageId: string | null;
};

type JogoDoPodio = JogoDaLista & { detalhe: string | null };

// Ranking em destaque: o 1º grande, com a capa desfocada de fundo, e o 2º e o 3º menores
function Podio({
  selo,
  criterio,
  jogos,
  rotuloDoLink,
}: {
  selo: string;
  criterio: string;
  jogos: JogoDoPodio[];
  rotuloDoLink: string;
}) {
  const [primeiro, ...outros] = jogos;
  const capaDe = (jogo: JogoDaLista) =>
    jogo.coverImageId ? urlCapa(jogo.coverImageId) : null;
  const capa = capaDe(primeiro);

  return (
    <div className="relative isolate flex min-h-[260px] flex-col overflow-hidden pb-12 md:flex-row md:items-stretch">
      {capa && (
        <Image
          src={capa}
          alt=""
          fill
          sizes="100vw"
          className="-z-20 scale-125 object-cover opacity-45 blur-2xl"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-cartao via-cartao/60 to-cartao/30"
      />

      <div className="flex flex-1 items-center gap-5 p-5 md:gap-7 md:p-6">
        <Link
          href={`/jogos/${primeiro.slug}`}
          className="relative block aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl bg-cartao-2 shadow-suave ring-1 ring-white/10 sm:w-32 md:w-36"
        >
          {capa && (
            <Image
              src={capa}
              alt={primeiro.title}
              fill
              sizes="144px"
              className="object-cover"
            />
          )}
          <span
            aria-hidden="true"
            className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-full bg-primaria font-display text-base font-bold text-sobre-primaria"
          >
            1
          </span>
        </Link>
        <div className="flex min-w-0 flex-col items-start gap-2">
          <span className="rounded-full bg-primaria/20 px-3 py-1 text-xs font-bold tracking-wide text-primaria-clara uppercase">
            {selo}
          </span>
          <h2 className="font-display text-2xl leading-tight font-bold text-balance md:text-4xl">
            {primeiro.title}
          </h2>
          {primeiro.detalhe && (
            <p className="text-sm font-semibold">{primeiro.detalhe}</p>
          )}
          <p className="text-xs text-texto-suave">{criterio}</p>
          <Link
            href={`/jogos/${primeiro.slug}`}
            className="mt-1 flex min-h-11 items-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
          >
            {rotuloDoLink}
          </Link>
        </div>
      </div>

      {outros.length > 0 && (
        <ol className="grid grid-cols-2 gap-3 px-5 pb-5 md:m-5 md:ml-0 md:flex md:w-80 md:shrink-0 md:flex-col md:justify-center md:gap-2 md:rounded-2xl md:bg-black/20 md:p-3">
          {outros.map((jogo, indice) => {
            const miniatura = capaDe(jogo);
            return (
              <li key={jogo.id}>
                <Link
                  href={`/jogos/${jogo.slug}`}
                  className="flex items-center gap-3 rounded-xl bg-black/20 p-2 hover:bg-black/30 md:bg-transparent md:hover:bg-white/10"
                >
                  <span className="relative block aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-lg bg-cartao-2 md:w-14">
                    {miniatura && (
                      <Image
                        src={miniatura}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-display text-sm font-bold text-primaria-clara">
                      {indice + 2}º
                    </span>
                    <span className="truncate text-sm font-bold md:text-base">{jogo.title}</span>
                    {jogo.detalhe && (
                      <span className="truncate text-xs text-texto-suave">
                        {jogo.detalhe}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

// Faixa do início para quem entrou: um destaque por vez. Se uma fonte falhar, só
// aquele destaque some.
export async function DestaquesDoInicio() {
  // A hora atual só vale depois de ler algo do pedido (Cache Components)
  await connection();
  const t = await getTranslations("InicioDestaques");
  // Os critérios e nomes dos rankings já existem na página inicial
  const tInicio = await getTranslations("Inicio");
  const agora = new Date();

  const [banners, emAlta, jogadosAqui, bemAvaliados] = await Promise.all([
    prisma.gachaBanner.findMany({
      where: {
        game: { in: ["HSR", "GENSHIN"] },
        bannerType: { in: ["11", "21", "301"] },
        startsAt: { lte: agora },
        endsAt: { gt: agora },
      },
      orderBy: [{ game: "asc" }, { startsAt: "asc" }],
    }),
    buscarEmAlta(3).catch(() => []),
    buscarMaisJogadosNoSite().catch(() => []),
    buscarMaisAvaliados(3).catch(() => []),
  ]);

  const nota = (n: number | null | undefined) =>
    n != null ? t("nota", { nota: Math.round(n) }) : null;

  const slides: SlideDoInicio[] = [];

  if (banners.length > 0) {
    const idsHsr = banners.filter((b) => b.game === "HSR").map((b) => b.featuredItemId);
    const chavesGenshin = banners
      .filter((b) => b.game === "GENSHIN")
      .map((b) => b.featuredItemId);
    const itens = await prisma.gachaItem.findMany({
      where: {
        OR: [
          { game: "HSR", itemId: { in: idsHsr } },
          { game: "GENSHIN", nameKey: { in: chavesGenshin } },
        ],
      },
      select: { game: true, itemId: true, nameKey: true, name: true, iconPath: true, rarity: true },
    });
    const item = (jogo: string, id: string) =>
      itens.find((i) => i.game === jogo && (jogo === "HSR" ? i.itemId : i.nameKey) === id);

    const jogos = [...new Set(banners.map((b) => b.game))];
    slides.push({
      id: "banners",
      conteudo: (
        <div className="relative isolate min-h-[260px] overflow-hidden p-5 pb-14 md:p-6 md:pb-14">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-gradient-to-br from-primaria/25 via-cartao to-cartao"
          />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-primaria-clara uppercase">
                <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-perigo" />
                {t("aoVivo")}
              </p>
              <h2 className="font-display text-2xl font-bold md:text-3xl">{t("banners.titulo")}</h2>
              <p className="text-sm text-texto-suave">{t("banners.texto")}</p>
            </div>
            <Link href="/banners" className="text-sm font-bold text-primaria-clara">
              {t("banners.ver")}
            </Link>
          </div>

          <div className="mt-4 flex flex-col gap-3 md:flex-row">
            {jogos.map((jogo) => {
              const lista = banners.filter((b) => b.game === jogo);
              const fim = Math.min(...lista.map((b) => b.endsAt?.getTime() ?? Infinity));
              const dias = Math.max(0, Math.ceil((fim - agora.getTime()) / 86_400_000));
              const gacha = GACHAS[jogo];
              return (
                <div
                  key={jogo}
                  // Largura proporcional ao número de personagens (só no computador)
                  style={
                    {
                      "--f": `${lista.length} 1 ${lista.length * 5.75 + 2}rem`,
                    } as React.CSSProperties
                  }
                  className={`flex min-w-0 flex-col gap-3 rounded-2xl border bg-gradient-to-br to-cartao-2/60 p-4 md:[flex:var(--f)] ${gacha?.borda ?? "border-borda"} ${gacha?.brilho ?? "from-cartao-2"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={{ pathname: "/banners", query: { jogo } }}
                      className="font-display font-bold"
                    >
                      {gacha?.nome ?? jogo}
                    </Link>
                    <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-bold">
                      {t("termina", { dias })}
                    </span>
                  </div>
                  <ul className="flex flex-wrap gap-3">
                    {lista.map((b) => {
                      const destaque = item(jogo, b.featuredItemId);
                      const nome = destaque?.name ?? b.name;
                      return (
                        <li key={b.bannerId} className="flex w-20 flex-col items-center gap-1">
                          <IconeDoItem
                            nome={nome}
                            iconPath={destaque?.iconPath ?? null}
                            raridade={destaque?.rarity ?? 5}
                            tipo="Character"
                            tamanho="grande"
                          />
                          <span className="w-full truncate text-center text-xs font-semibold">
                            {nome}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      ),
    });
  }

  if (emAlta.length > 0) {
    slides.push({
      id: "em-alta",
      conteudo: (
        <Podio
          selo={tInicio("emAlta")}
          criterio={tInicio("criterioEmAlta")}
          rotuloDoLink={t("verJogo")}
          jogos={emAlta.slice(0, 3).map((j) => ({ ...j, detalhe: nota(j.totalRating) }))}
        />
      ),
    });
  }

  if (jogadosAqui.length > 0) {
    slides.push({
      id: "jogados-aqui",
      conteudo: (
        <Podio
          selo={tInicio("rankSite")}
          criterio={tInicio("criterioSite")}
          rotuloDoLink={t("verJogo")}
          jogos={jogadosAqui.slice(0, 3).map((j) => ({
            ...j,
            detalhe: t("jogando", { count: j.jogando }),
          }))}
        />
      ),
    });
  }

  if (bemAvaliados.length > 0) {
    slides.push({
      id: "bem-avaliados",
      conteudo: (
        <Podio
          selo={tInicio("maisAvaliados")}
          criterio={tInicio("criterioAvaliados")}
          rotuloDoLink={t("verJogo")}
          jogos={bemAvaliados.slice(0, 3).map((j) => ({ ...j, detalhe: nota(j.totalRating) }))}
        />
      ),
    });
  }

  return (
    <CarrosselDoInicio
      slides={slides}
      rotulos={{
        titulo: t("titulo"),
        anterior: t("anterior"),
        proximo: t("proximo"),
        pausar: t("pausar"),
        continuar: t("continuar"),
        irPara: t("irPara", { n: "{n}" }),
      }}
    />
  );
}
