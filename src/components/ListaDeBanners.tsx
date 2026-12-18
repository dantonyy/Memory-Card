import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { chaveDoNome } from "@/lib/gacha-regras";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { IconeDoItem } from "./IconeDoItem";
import { classesDoBotao } from "./ui/Botao";
import { LinhaDoTempoDeBanners } from "./LinhaDoTempoDeBanners";
import { ListaComVerMais } from "./ListaComVerMais";

type Item = {
  name: string;
  iconPath: string | null;
  rarity: number;
  itemType: string;
};

// Banners que começam e terminam juntos viram um bloco só (uma fase)
type Fase = {
  id: number;
  jogo: string;
  inicio: Date;
  fim: Date;
  versao: string;
  banners: {
    bannerId: string;
    bannerType: string;
    featuredItemId: string;
    featuredFourIds: string[];
    name: string;
  }[];
};

// Tipos de banner: Honkai 11/21 = personagem, 12/22 = cone; Genshin 301 = personagem,
// 302 = arma, 500 = crônica
const TIPOS_PERSONAGEM = ["11", "21", "301"];
const TIPOS_ARMA = ["12", "22", "302"];
const TIPOS_CRONICA = ["500"];
const NOME_DO_JOGO: Record<string, string> = { HSR: "Honkai", GENSHIN: "Genshin" };

// No Honkai o item é achado pelo id do jogo; no Genshin, pela chave do nome
const chaveDoItem = (jogo: string, id: string) => `${jogo}:${id}`;

export async function ListaDeBanners({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; jogo?: string | string[] }>;
}) {
  // A sessão vem primeiro: só depois de ler o pedido dá para usar a hora atual
  const sessao = await obterSessao();
  const { q, jogo } = await searchParams;
  // ?jogo=GENSHIN abre a página já filtrada (só valem os jogos que temos)
  const jogoFiltro = jogo === "HSR" || jogo === "GENSHIN" ? jogo : null;
  const busca = (typeof q === "string" ? q : "").trim().slice(0, 60);

  const [t, locale, banners, itens, pulls] = await Promise.all([
    getTranslations("Banners"),
    getLocale(),
    prisma.gachaBanner.findMany({
      where: {
        game: { in: ["HSR", "GENSHIN"] },
        rascunho: false,
        startsAt: { not: null },
        endsAt: { not: null },
      },
      orderBy: [{ startsAt: "desc" }, { bannerId: "asc" }],
    }),
    prisma.gachaItem.findMany({
      where: { game: { in: ["HSR", "GENSHIN"] } },
      select: {
        game: true,
        nameKey: true,
        itemId: true,
        name: true,
        iconPath: true,
        rarity: true,
        itemType: true,
      },
    }),
    sessao
      ? prisma.gachaPull.findMany({
          where: {
            account: { userId: sessao.user.id, game: "HSR" },
            bannerId: { not: null },
          },
          select: { bannerId: true, name: true, rarity: true },
          orderBy: { pulledAt: "asc" },
        })
      : Promise.resolve([]),
  ]);

  if (banners.length === 0) {
    return <p className="text-sm text-texto-suave">{t("semDados")}</p>;
  }

  const itemPorId = new Map<string, Item>(
    itens.flatMap((i) => {
      const id = i.game === "HSR" ? i.itemId : i.nameKey;
      return id ? [[chaveDoItem(i.game, id), i] as const] : [];
    }),
  );

  const meus = new Map<string, { total: number; cinco: string[] }>();
  for (const pull of pulls) {
    if (!pull.bannerId) continue;
    const atual = meus.get(pull.bannerId) ?? { total: 0, cinco: [] };
    atual.total++;
    if (pull.rarity === 5 && pull.name) atual.cinco.push(pull.name);
    meus.set(pull.bannerId, atual);
  }

  const fasesPorChave = new Map<string, Fase>();
  for (const banner of banners) {
    const { startsAt, endsAt } = banner;
    if (!startsAt || !endsAt) continue;
    // Por dia: os horários variam alguns minutos entre banners da mesma fase
    const chave = `${banner.game}_${startsAt.toISOString().slice(0, 10)}_${endsAt.toISOString().slice(0, 10)}`;
    const fase = fasesPorChave.get(chave) ?? {
      id: fasesPorChave.size,
      jogo: banner.game,
      inicio: startsAt,
      fim: endsAt,
      versao: banner.version,
      banners: [],
    };
    fase.versao ||= banner.version;
    fase.banners.push({
      bannerId: banner.bannerId,
      bannerType: banner.bannerType,
      featuredItemId: banner.featuredItemId,
      featuredFourIds: banner.featuredFourIds ?? [],
      name: banner.name,
    });
    fasesPorChave.set(chave, fase);
  }

  const termo = chaveDoNome(busca);
  const fases = [...fasesPorChave.values()].filter(
    (fase) =>
      (!jogoFiltro || fase.jogo === jogoFiltro) &&
      (termo === "" ||
      fase.banners.some((b) =>
        [b.featuredItemId, ...b.featuredFourIds].some((id) =>
          chaveDoNome(itemPorId.get(chaveDoItem(fase.jogo, id))?.name ?? "").includes(
            termo,
          ),
        ),
      )),
  );

  const agora = new Date();
  const noAr = fases.filter((f) => f.inicio <= agora && f.fim > agora);
  const emBreve = fases.filter((f) => f.inicio > agora).reverse();
  const anteriores = fases.filter((f) => f.fim <= agora);

  const formatar = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  function icone(jogo: string, id: string, tamanho: "pequeno" | "medio") {
    const item = itemPorId.get(chaveDoItem(jogo, id));
    return (
      <IconeDoItem
        nome={item?.name ?? "?"}
        iconPath={item?.iconPath ?? null}
        raridade={item?.rarity ?? 4}
        tipo={
          item?.itemType === "Light Cone" || item?.itemType === "Weapon"
            ? "Weapon"
            : "Character"
        }
        tamanho={tamanho}
      />
    );
  }

  function grupo(fase: Fase, titulo: string, tipos: string[]) {
    const lista = fase.banners.filter((b) => tipos.includes(b.bannerType));
    if (lista.length === 0) return null;

    return (
      <div className="flex flex-col gap-1">
        <p className="text-xs font-bold tracking-wide text-texto-suave uppercase">
          {titulo}
        </p>
        <ul className="flex flex-col divide-y divide-white/10">
          {lista.map((banner) => {
            // Crônica: a pessoa escolhe entre os 5★ em destaque, então mostramos todos
            if (TIPOS_CRONICA.includes(banner.bannerType)) {
              return (
                <li key={banner.bannerId} className="flex flex-col gap-2 py-2">
                  <span className="font-semibold">{banner.name}</span>
                  <ul className="flex flex-wrap gap-2">
                    {[banner.featuredItemId, ...banner.featuredFourIds].map((id) => (
                      <li
                        key={id}
                        title={itemPorId.get(chaveDoItem(fase.jogo, id))?.name}
                      >
                        {icone(fase.jogo, id, "pequeno")}
                        <span className="sr-only">
                          {itemPorId.get(chaveDoItem(fase.jogo, id))?.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            }
            const destaque = itemPorId.get(chaveDoItem(fase.jogo, banner.featuredItemId));
            const meu = meus.get(banner.bannerId);
            return (
              <li key={banner.bannerId} className="flex flex-col gap-1 py-2">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <div className="flex min-w-0 items-center gap-3">
                    {icone(fase.jogo, banner.featuredItemId, "medio")}
                    <div className="flex min-w-0 flex-col">
                      <span className="font-semibold">
                        {destaque?.name ?? banner.featuredItemId}
                      </span>
                      <span className="text-xs text-texto-suave">
                        {[
                          banner.name,
                          banner.bannerType.startsWith("2")
                            ? t("colaboracao")
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                  </div>
                  {banner.featuredFourIds.length > 0 && (
                    <ul className="flex gap-2">
                      {banner.featuredFourIds.map((id) => (
                        <li
                          key={id}
                          title={itemPorId.get(chaveDoItem(fase.jogo, id))?.name}
                        >
                          {icone(fase.jogo, id, "pequeno")}
                          <span className="sr-only">
                            {itemPorId.get(chaveDoItem(fase.jogo, id))?.name}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {meu && (
                  <p className="text-xs font-semibold text-menta">
                    {t("voce", { n: meu.total })}
                    {meu.cinco.length > 0 &&
                      ` · ${t("seus5", { nomes: meu.cinco.join(", ") })}`}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  function conteudoDaFase(fase: Fase, mostrarPrazo: boolean) {
    const dias = Math.floor((fase.fim.getTime() - agora.getTime()) / 86_400_000);
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg">
            {NOME_DO_JOGO[fase.jogo] ?? fase.jogo}
            {fase.jogo === "GENSHIN" && fase.versao
              ? ` · ${t("versao", { v: fase.versao })}`
              : ""}
          </h3>
          <span className="text-xs text-texto-suave">
            {formatar.format(fase.inicio)} – {formatar.format(fase.fim)}
            {mostrarPrazo && ` · ${t("terminaEm", { dias })}`}
          </span>
        </div>
        {grupo(fase, t("personagens"), TIPOS_PERSONAGEM)}
        {grupo(fase, fase.jogo === "GENSHIN" ? t("armas") : t("cones"), TIPOS_ARMA)}
        {grupo(fase, t("cronica"), TIPOS_CRONICA)}
      </div>
    );
  }

  function secao(titulo: string, lista: Fase[], mostrarPrazo = false) {
    if (lista.length === 0) return null;
    return (
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl">{titulo}</h2>
        {lista.map((fase) => (
          <div
            key={fase.id}
            className="vidro rounded-[20px] border border-luz p-4 md:p-5"
          >
            {conteudoDaFase(fase, mostrarPrazo)}
          </div>
        ))}
      </section>
    );
  }

  // Escala: começa 45 dias atrás (meia-noite UTC) e vai até o último banner
  const inicioDaEscala =
    Math.floor((agora.getTime() - 45 * 86_400_000) / 86_400_000) * 86_400_000;
  const itensDaLinha = banners.flatMap((banner) => {
    if (
      !banner.startsAt ||
      !banner.endsAt ||
      banner.endsAt.getTime() <= inicioDaEscala
    ) {
      return [];
    }
    const cronica = TIPOS_CRONICA.includes(banner.bannerType);
    // O banner de arma do Genshin tem dois 5★ em destaque (o segundo fica em
    // featuredFourIds): cada um ganha a sua barra
    const destaques =
      banner.game === "GENSHIN" && banner.bannerType === "302"
        ? [
            banner.featuredItemId,
            ...(banner.featuredFourIds ?? []).filter(
              (id) => itemPorId.get(chaveDoItem(banner.game, id))?.rarity === 5,
            ),
          ]
        : [banner.featuredItemId];
    return destaques.map((id) => {
      const item = itemPorId.get(chaveDoItem(banner.game, id));
      return {
        id: `${banner.game}:${banner.bannerId}:${id}`,
        jogo: banner.game,
        tipo: TIPOS_ARMA.includes(banner.bannerType)
          ? ("arma" as const)
          : cronica
            ? ("cronica" as const)
            : ("personagem" as const),
        // Na crônica o destaque é uma lista de itens, então o título é o do banner
        titulo: cronica ? banner.name : (item?.name ?? banner.name),
        // A fonte do Honkai marca a versão errada (4.4 em vez de 4.7), então só o
        // Genshin mostra versão; o período aparece sempre
        subtitulo: banner.game === "GENSHIN" && banner.version ? `v${banner.version}` : "",
        iconPath: item?.iconPath ?? null,
        inicio: banner.startsAt!.getTime(),
        fim: banner.endsAt!.getTime(),
      };
    });
  });

  return (
    <div className="flex flex-col gap-6">
      <LinhaDoTempoDeBanners
        itens={itensDaLinha}
        jogoInicial={jogoFiltro ?? undefined}
        inicioDaEscala={inicioDaEscala}
        locale={locale}
        rotulos={{
          titulo: t("linhaDoTempo"),
          todos: t("todos"),
          hoje: t("hoje"),
          semDados: t("jogoSemDados"),
          restam: t("restam", { n: "{n}" }),
          personagens: t("personagens"),
          cones: t("cones"),
          armas: t("armas"),
          armasECones: t("armasECones"),
          cronica: t("cronica"),
        }}
      />

      {/* Formulário simples: a busca vai na própria URL (?q=) */}
      <form method="get" role="search" className="flex flex-wrap gap-2">
        {jogoFiltro && <input type="hidden" name="jogo" value={jogoFiltro} />}
        <input
          type="search"
          name="q"
          defaultValue={busca}
          aria-label={t("buscar")}
          placeholder={t("buscar")}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-luz bg-white/[.06] px-4 text-sm text-texto outline-none placeholder:text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria-clara"
        />
        <button
          type="submit"
          className={classesDoBotao({ variante: "primario" })}
        >
          {t("botaoBuscar")}
        </button>
        {busca && (
          <Link
            href="/banners"
            className="flex min-h-11 items-center px-2 text-sm font-semibold text-primaria-clara hover:underline"
          >
            {t("limpar")}
          </Link>
        )}
      </form>

      {fases.length === 0 && (
        <p className="text-sm text-texto-suave">{t("vazio")}</p>
      )}
      {secao(t("noAr"), noAr, true)}
      {secao(t("emBreve"), emBreve)}
      {anteriores.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl">{t("anteriores")}</h2>
          <ListaComVerMais
            key={busca}
            porVez={6}
            classeDoItem="vidro rounded-[20px] border border-luz p-4 md:p-5"
            rotuloVerMais={t("verMais")}
            itens={anteriores.map((fase) => ({
              id: fase.id,
              conteudo: conteudoDaFase(fase, false),
            }))}
          />
        </section>
      )}
    </div>
  );
}
