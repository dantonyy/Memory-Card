import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { urlCapa } from "@/lib/jogos";

type Jogo = {
  id: number;
  title: string;
  slug: string;
  coverImageId: string | null;
  total?: number;
};

// Capas que filtram as publicações. No celular é uma fileira que rola de lado;
// no computador, uma grade na lateral.
export async function LateralDaComunidade({
  grupos,
  escolhido,
}: {
  grupos: { titulo: string; jogos: Jogo[] }[];
  escolhido: string | null;
}) {
  const t = await getTranslations("Comunidade");

  return (
    <>
      {grupos
        .filter((grupo) => grupo.jogos.length > 0)
        .map((grupo) => (
          <section
            key={grupo.titulo}
            className="vidro min-w-0 rounded-[20px] border border-luz p-4"
          >
            <h2 className="font-display text-[17px]">{grupo.titulo}</h2>
            <ul className="mt-3 flex gap-3 overflow-x-auto p-1 lg:grid lg:grid-cols-3 lg:overflow-visible">
              {grupo.jogos.map((jogo) => {
                const ativo = jogo.slug === escolhido;

                return (
                  <li key={jogo.id} className="w-20 shrink-0 lg:w-auto">
                    {/* Tocar de novo no jogo marcado tira o filtro */}
                    <Link
                      href={
                        ativo ? "/comunidade" : `/comunidade?jogo=${jogo.slug}`
                      }
                      aria-current={ativo ? "true" : undefined}
                      title={jogo.title}
                      className="flex flex-col gap-1"
                    >
                      <span
                        className={`relative block aspect-[3/4] overflow-hidden rounded-[14px] border border-luz bg-cartao-2 ${
                          ativo ? "ring-2 ring-primaria-clara" : ""
                        }`}
                      >
                        {jogo.coverImageId && (
                          <Image
                            src={urlCapa(jogo.coverImageId)}
                            alt=""
                            fill
                            sizes="110px"
                            className="object-cover"
                          />
                        )}
                      </span>
                      <span className="truncate text-xs font-semibold">
                        {jogo.title}
                      </span>
                      {jogo.total !== undefined && (
                        <span className="text-[11px] text-texto-suave">
                          {t("totalDePosts", { total: jogo.total })}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </>
  );
}
