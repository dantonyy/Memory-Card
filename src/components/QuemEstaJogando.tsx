import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { Avatar } from "./Avatar";

// Quantas fotos aparecem; o resto vira "e mais N"
const MOSTRAR = 12;

// Quem tem este jogo como "Jogando" na biblioteca. O número conta todo mundo (é só um
// total); as fotos mostram só quem deixou o perfil e a biblioteca públicos.
export async function QuemEstaJogando({ gameId }: { gameId: number }) {
  const t = await getTranslations("QuemEstaJogando");

  const [total, pessoas] = await Promise.all([
    prisma.libraryEntry.count({
      where: { gameId, status: "PLAYING", user: { blockedAt: null } },
    }),
    prisma.libraryEntry.findMany({
      where: {
        gameId,
        status: "PLAYING",
        user: {
          blockedAt: null,
          profilePublic: true,
          libraryPublic: true,
          username: { not: null },
        },
      },
      // Quem começou a jogar há pouco aparece primeiro
      orderBy: [{ statusChangedAt: "desc" }, { id: "asc" }],
      take: MOSTRAR,
      select: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            displayUsername: true,
            image: true,
            bordaDoAvatar: true,
          },
        },
      },
    }),
  ]);

  const outros = total - pessoas.length;

  return (
    <section
      aria-labelledby="jogando-titulo"
      className="rounded-cartao bg-cartao/85 p-4 shadow-suave backdrop-blur-md md:p-5"
    >
      <h2 id="jogando-titulo" className="font-display text-lg font-bold">
        {t("titulo")}
      </h2>

      {total === 0 ? (
        <p className="mt-3 text-sm text-texto-suave">{t("vazio")}</p>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-sm font-semibold text-texto-suave">
            {t("total", { count: total })}
          </p>
          {pessoas.length > 0 && (
            <ul className="flex flex-wrap items-center gap-2">
              {pessoas.map(({ user }) => {
                const nome = user.displayUsername ?? user.username ?? user.name;
                return (
                  <li key={user.id}>
                    <Link
                      href={`/u/${user.username}`}
                      title={`${user.name} (@${nome})`}
                      className="flex min-h-11 min-w-11 items-center justify-center"
                    >
                      <Avatar
                        image={user.image}
                        nome={user.name}
                        borda={user.bordaDoAvatar}
                        tamanho="pequeno"
                      />
                      <span className="sr-only">{user.name}</span>
                    </Link>
                  </li>
                );
              })}
              {outros > 0 && (
                <li className="px-1 text-sm text-texto-suave">
                  {t("outros", { count: outros })}
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
