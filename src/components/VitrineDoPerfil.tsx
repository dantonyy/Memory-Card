import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  buscarVitrine,
  PRIMEIRO_FAVORITO,
  SLOT_DO_MOMENTO,
  ULTIMO_FAVORITO,
} from "@/lib/favoritos";
import { urlCapa } from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { SeletorDeFavorito } from "./SeletorDeFavorito";
import { SeloDeStatus } from "./SeloDeStatus";

type JogoDaVitrine = {
  id: number;
  title: string;
  slug: string;
  coverImageId: string | null;
};

const SLOTS_DA_LISTA = Array.from(
  { length: ULTIMO_FAVORITO - PRIMEIRO_FAVORITO + 1 },
  (_, indice) => PRIMEIRO_FAVORITO + indice,
);

const classeDoRotulo =
  "text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase";

// Pílulas de informação do jogo do momento (canvas Aurora)
const classeEtiqueta =
  "inline-flex h-[22px] items-center gap-1.5 rounded-full border border-[rgba(183,156,255,.3)] bg-[rgba(139,92,246,.18)] px-2.5 text-[11px] font-bold whitespace-nowrap text-texto";

// Informações extras do jogo do momento. O que vem da biblioteca da pessoa
// (status, horas e nota dela) só aparece para quem pode ver a biblioteca.
async function DetalhesDoMomento({
  jogoId,
  donoId,
  mostrarBiblioteca,
}: {
  jogoId: number;
  donoId: string;
  mostrarBiblioteca: boolean;
}) {
  const [t, tJogo, format, jogo, entrada] = await Promise.all([
    getTranslations("PerfilPublico"),
    getTranslations("Jogo"),
    getFormatter(),
    prisma.game.findUnique({
      where: { id: jogoId },
      select: {
        summary: true,
        releasedAt: true,
        totalRating: true,
        genres: { select: { name: true }, take: 3 },
      },
    }),
    mostrarBiblioteca
      ? prisma.libraryEntry.findUnique({
          where: { userId_gameId: { userId: donoId, gameId: jogoId } },
          select: {
            status: true,
            minutesPlayed: true,
            rating: true,
            achievementsUnlocked: true,
            achievementsTotal: true,
          },
        })
      : null,
  ]);
  if (!jogo) return null;

  const sobre = [
    // UTC para o ano não voltar um para trás no horário do Brasil
    jogo.releasedAt?.getUTCFullYear(),
    ...jogo.genres.map((genero) => genero.name),
  ]
    .filter(Boolean)
    .join(" · ");
  const horas = entrada ? Math.round(entrada.minutesPlayed / 60) : 0;

  return (
    <>
      {sobre && <p className="text-sm text-texto-suave">{sobre}</p>}

      <ul className="flex flex-wrap items-center gap-2">
        {entrada && (
          <li>
            <SeloDeStatus
              status={entrada.status}
              rotulo={tJogo(`status.${entrada.status}`)}
            />
          </li>
        )}
        {horas > 0 && (
          <li className={classeEtiqueta}>
            {t("vitrineHoras", { horas: format.number(horas) })}
          </li>
        )}
        {entrada?.achievementsTotal ? (
          <li className={classeEtiqueta}>
            {t("vitrineConquistas", {
              feitas: entrada.achievementsUnlocked ?? 0,
              total: entrada.achievementsTotal,
            })}
          </li>
        ) : null}
        {entrada && entrada.rating !== null && (
          <li className={classeEtiqueta}>
            <span>{t("vitrineNota")}</span>
            <span className="text-amarelo">
              ★{" "}
              {format.number(entrada.rating / 20, { maximumFractionDigits: 1 })}
            </span>
          </li>
        )}
        {jogo.totalRating !== null && (
          <li className={classeEtiqueta}>
            <span>IGDB</span>
            <span className="text-texto-suave">
              ★{" "}
              {format.number(jogo.totalRating / 10, { maximumFractionDigits: 1 })}
            </span>
          </li>
        )}
      </ul>

      {jogo.summary && (
        <p className="line-clamp-3 max-w-2xl text-[13px] leading-[1.55] text-texto-suave max-md:hidden">
          {jogo.summary}
        </p>
      )}
    </>
  );
}

// Cartão de um jogo da vitrine (ou o espaço vazio, que só o dono vê).
// Com semTitulo, a capa aparece sozinha (o título fica ao lado, no destaque).
function CartaoDaVitrine({
  jogo,
  textoVazio,
  semTitulo = false,
}: {
  jogo: JogoDaVitrine | null;
  textoVazio: string;
  semTitulo?: boolean;
}) {
  if (!jogo) {
    return (
      <div className="flex aspect-[3/4] items-center justify-center rounded-[14px] border border-dashed border-white/30 p-2 text-center text-xs text-texto-suave">
        {textoVazio}
      </div>
    );
  }

  return (
    <Link
      href={`/jogos/${jogo.slug}`}
      className="relative block aspect-[3/4] overflow-hidden rounded-[14px] border border-white/30 bg-cartao-2"
    >
      {jogo.coverImageId && (
        <Image
          src={urlCapa(jogo.coverImageId)}
          alt=""
          fill
          sizes="(min-width: 768px) 196px, 144px"
          className="object-cover"
        />
      )}
      {!semTitulo && (
        <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-fundo/90 to-transparent p-3 pt-10 font-display text-lg leading-none text-texto">
          {jogo.title}
        </span>
      )}
    </Link>
  );
}

export async function VitrineDoPerfil({
  params,
}: {
  params: Promise<{ usuario: string }>;
}) {
  const { usuario } = await params;
  const [t, sessao] = await Promise.all([
    getTranslations("PerfilPublico"),
    obterSessao(),
  ]);

  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true, libraryPublic: true },
  });
  // Se a pessoa não existe, o cabeçalho já mostrou o 404.
  if (!dono) return null;

  const souEu = sessao?.user.id === dono.id;
  const vitrine = await buscarVitrine(dono.id);
  const porSlot = new Map(
    vitrine.favoritos.map((favorito) => [favorito.slot, favorito.game]),
  );

  // Sem vitrine montada, o visitante vê os últimos jogos da biblioteca
  if (!souEu && !vitrine.momento && porSlot.size === 0) {
    if (!dono.libraryPublic) return null;
    const recentes = await prisma.libraryEntry.findMany({
      where: { userId: dono.id },
      orderBy: { statusChangedAt: "desc" },
      take: 6,
      select: {
        game: {
          select: { id: true, title: true, slug: true, coverImageId: true },
        },
      },
    });
    if (recentes.length === 0) return null;

    return (
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl">{t("ultimosJogos")}</h2>
        <ul className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {recentes.map(({ game }) => (
            <li key={game.id}>
              <CartaoDaVitrine jogo={game} textoVazio="" />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  // Só o dono escolhe, e só entre os jogos da própria biblioteca (a busca
  // fica em /api/minha-biblioteca). Aqui basta saber se ela tem algum jogo.
  const temBiblioteca = souEu
    ? (await prisma.libraryEntry.count({ where: { userId: dono.id } })) > 0
    : false;

  const mostrarMomento = souEu || vitrine.momento !== null;
  const temFavoritoParaMostrar = souEu || porSlot.size > 0;
  const momento = vitrine.momento;

  return (
    <section className="flex flex-col gap-5">
      <h2 className="font-display text-xl">{t("vitrineTitulo")}</h2>

      {mostrarMomento && (
        <div className="vidro rounded-[20px] border border-luz p-3.5 md:p-[18px]">
          <div className="flex items-center gap-4 md:gap-8">
            <div className="w-24 shrink-0 self-start md:w-[150px]">
              <CartaoDaVitrine
                jogo={momento}
                textoVazio={t("favoritoEscolher")}
                semTitulo
              />
            </div>

            <div className="flex min-w-0 flex-col gap-2 md:gap-3">
              <p className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase">
                {t("jogoDoMomento")}
              </p>
              {momento && (
                <Link
                  href={`/jogos/${momento.slug}`}
                  className="font-display text-2xl leading-tight md:text-[30px]"
                >
                  {momento.title}
                </Link>
              )}
              {momento && (
                <DetalhesDoMomento
                  jogoId={momento.id}
                  donoId={dono.id}
                  mostrarBiblioteca={souEu || dono.libraryPublic}
                />
              )}
              {souEu && (
                <SeletorDeFavorito
                  slot={SLOT_DO_MOMENTO}
                  atual={momento?.id ?? null}
                  rotulo={t("jogoDoMomento")}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {temFavoritoParaMostrar && (
        <>
          <ul className="grid grid-cols-3 gap-3 md:grid-cols-5 md:gap-4">
            {SLOTS_DA_LISTA.map((slot) => {
              const jogo = porSlot.get(slot) ?? null;
              if (!jogo && !souEu) return null;

              return (
                <li key={slot} className="flex flex-col gap-2">
                  <p className={classeDoRotulo}>#{slot}</p>
                  <CartaoDaVitrine
                    jogo={jogo}
                    textoVazio={t("favoritoEscolher")}
                  />
                  {souEu && (
                    <SeletorDeFavorito
                      slot={slot}
                      atual={jogo?.id ?? null}
                      rotulo={t("favoritoPosicao", { n: slot })}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {souEu && !temBiblioteca && (
        <p className="text-sm text-texto-suave">{t("vitrineSemBiblioteca")}</p>
      )}
    </section>
  );
}
