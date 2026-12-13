import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehModerador } from "@/lib/admin";
import { buscarPostagens } from "@/lib/buscar-postagens";
import { rotulosDoFiltro } from "@/lib/rotulos-do-filtro";
import { obterSessao } from "@/lib/sessao";
import { FiltroPorTag } from "./FiltroPorTag";
import { itensDasPostagens } from "./itensDasPostagens";
import { NovaPostagem } from "./NovaPostagem";

export async function DiscussaoDoJogo({ gameId }: { gameId: number }) {
  const [t, sessao] = await Promise.all([
    getTranslations("Comunidade"),
    obterSessao(),
  ]);
  const meuId = sessao?.user.id ?? null;
  const [postagens, moderador] = await Promise.all([
    buscarPostagens(meuId, { gameId }, 100),
    ehModerador(),
  ]);
  const itens = await itensDasPostagens(postagens, {
    meuId,
    moderador,
    mostrarJogo: false,
  });

  const rotulos = await rotulosDoFiltro();

  return (
    <section aria-labelledby="discussao-titulo" className="flex flex-col gap-3">
      <h2 id="discussao-titulo" className="font-display text-xl font-bold">
        {t("discussao")}
      </h2>

      {sessao ? (
        <NovaPostagem jogoFixo={gameId} />
      ) : (
        <p className="text-sm text-texto-suave">
          {t("entrarParaPublicar")}{" "}
          <Link
            href="/entrar"
            className="font-semibold text-primaria-clara underline"
          >
            {t("entrar")}
          </Link>
        </p>
      )}

      <FiltroPorTag
        itens={itens}
        rotulos={rotulos}
        vazio={t("vazioJogo")}
        rotuloVerMais={t("verMais")}
      />
    </section>
  );
}
