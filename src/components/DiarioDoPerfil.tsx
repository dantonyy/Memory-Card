import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { urlCapa } from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { ChipNota } from "./ChipNota";

// "Diário": os últimos jogos zerados ou avaliados.
// Quem chama decide se a pessoa que está olhando pode ver a biblioteca.
export async function DiarioDoPerfil({
  pessoaId,
  hrefDaBiblioteca,
}: {
  pessoaId: string;
  hrefDaBiblioteca: string;
}) {
  const [t, format, registros] = await Promise.all([
    getTranslations("PerfilPublico"),
    getFormatter(),
    prisma.libraryEntry.findMany({
      where: {
        userId: pessoaId,
        OR: [{ status: "COMPLETED" }, { rating: { not: null } }],
      },
      orderBy: { statusChangedAt: "desc" },
      take: 5,
      select: {
        id: true,
        status: true,
        rating: true,
        finishedAt: true,
        game: { select: { title: true, slug: true, coverImageId: true } },
      },
    }),
  ]);

  if (registros.length === 0) return null;

  return (
    <section aria-labelledby="diario-titulo" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="diario-titulo" className="font-display text-lg font-bold">
          {t("diarioTitulo")}
        </h2>
        <Link
          href={hrefDaBiblioteca}
          scroll={false}
          className="text-sm font-bold text-primaria-clara"
        >
          {t("diarioVerTudo")}
        </Link>
      </div>

      <ul className="flex flex-col gap-3">
        {registros.map((registro) => (
          <li key={registro.id}>
            <Link
              href={`/jogos/${registro.game.slug}`}
              className="flex items-center gap-3 rounded-2xl bg-cartao p-2 pr-3"
            >
              {registro.game.coverImageId ? (
                <Image
                  src={urlCapa(registro.game.coverImageId, "t_cover_small")}
                  alt=""
                  width={40}
                  height={52}
                  className="h-[52px] w-10 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <span className="h-[52px] w-10 shrink-0 rounded-lg bg-cartao-2" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {registro.game.title}
                </span>
                <span className="block text-xs text-texto-suave">
                  {registro.status !== "COMPLETED"
                    ? t("diarioAvaliado")
                    : registro.finishedAt
                      ? t("diarioZeradoEm", {
                          data: format.dateTime(registro.finishedAt, {
                            day: "numeric",
                            month: "short",
                            timeZone: "UTC",
                          }),
                        })
                      : t("diarioZerado")}
                </span>
              </span>
              {registro.rating != null && (
                <ChipNota nota={registro.rating} estrelas />
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
