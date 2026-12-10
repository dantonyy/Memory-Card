import Image from "next/image";
import { getTranslations } from "next-intl/server";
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
  "text-xs font-bold tracking-wide text-texto-suave uppercase";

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
      <div className="flex aspect-[3/4] items-center justify-center rounded-cartao border-2 border-dashed border-borda p-2 text-center text-xs text-texto-suave">
        {textoVazio}
      </div>
    );
  }

  return (
    <Link
      href={`/jogos/${jogo.slug}`}
      className="relative block aspect-[3/4] overflow-hidden rounded-cartao bg-cartao shadow-suave"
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
        <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-tinta/85 to-transparent p-3 pt-10 font-display text-lg leading-none text-white">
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
    select: { id: true },
  });
  // Se a pessoa não existe, o cabeçalho já mostrou o 404.
  if (!dono) return null;

  const souEu = sessao?.user.id === dono.id;
  const vitrine = await buscarVitrine(dono.id);
  const porSlot = new Map(
    vitrine.favoritos.map((favorito) => [favorito.slot, favorito.game]),
  );

  // Visitante não vê uma vitrine vazia
  if (!souEu && !vitrine.momento && porSlot.size === 0) return null;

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
      <h2 className="font-display text-2xl font-bold">{t("vitrineTitulo")}</h2>

      {mostrarMomento && (
        <div className="relative isolate overflow-hidden rounded-cartao border border-primaria-clara/60 bg-cartao p-4 shadow-[0_18px_60px_-12px] shadow-primaria/40 md:p-6">
          {/* Fundo: a própria capa, desfocada, para dar brilho ao bloco */}
          {momento?.coverImageId && (
            <Image
              src={urlCapa(momento.coverImageId)}
              alt=""
              fill
              sizes="(min-width: 768px) 700px, 100vw"
              aria-hidden="true"
              className="-z-10 scale-125 object-cover opacity-30 blur-2xl"
            />
          )}

          <div className="flex items-center gap-4 md:gap-8">
            <div className="w-28 shrink-0 md:w-48">
              <CartaoDaVitrine
                jogo={momento}
                textoVazio={t("favoritoEscolher")}
                semTitulo
              />
            </div>

            <div className="flex min-w-0 flex-col gap-2 md:gap-3">
              <p className="text-xs font-bold tracking-widest text-primaria-clara uppercase">
                {t("jogoDoMomento")}
              </p>
              {momento && (
                <Link
                  href={`/jogos/${momento.slug}`}
                  className="font-display text-xl leading-tight font-bold md:text-4xl"
                >
                  {momento.title}
                </Link>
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
          <hr className="border-borda" />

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
