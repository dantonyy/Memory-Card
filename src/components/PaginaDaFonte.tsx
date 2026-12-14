import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarNoticias, FONTES } from "@/lib/noticias";
import { cartoesDeNoticias } from "./cartoesDeNoticias";
import { ListaComVerMais } from "./ListaComVerMais";

export async function PaginaDaFonte({ id }: { id: string }) {
  const fonte = FONTES.find((f) => f.id === id);
  if (!fonte) notFound();

  const [t, locale, todas] = await Promise.all([
    getTranslations("Noticias"),
    getLocale(),
    buscarNoticias(),
  ]);
  const itens = cartoesDeNoticias(
    todas.filter((noticia) => noticia.fonte === fonte.id),
    { locale, rotuloNovaAba: t("abreEmNovaAba"), linkDaFonte: false },
  );

  // Computador: a fonte na lateral e as matérias à direita. Celular: tudo empilha
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
      <aside className="flex min-w-0 flex-col gap-4">
        <section className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 md:p-6">
          <div
            aria-hidden="true"
            className="flex size-20 items-center justify-center rounded-2xl bg-cartao-2 font-display text-3xl font-bold text-primaria-clara"
          >
            {fonte.nome[0]}
          </div>
          <h1 className="font-display text-2xl font-bold">{fonte.nome}</h1>
          <p className="text-sm text-texto-suave">
            {t(`descricoes.${fonte.id}`)}
          </p>
          <a
            href={fonte.site}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center justify-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
          >
            {t("visitarSite")}
          </a>
        </section>

        <nav className="flex flex-col gap-2 rounded-cartao bg-cartao p-4">
          <h2 className="font-display font-bold">{t("outrasFontes")}</h2>
          {FONTES.filter((f) => f.id !== fonte.id).map((outra) => (
            <Link
              key={outra.id}
              href={`/noticias/${outra.id}`}
              className="flex min-h-11 items-center rounded-full bg-cartao-2 px-5 text-sm font-semibold"
            >
              {outra.nome}
            </Link>
          ))}
          <Link
            href="/noticias"
            className="flex min-h-11 items-center text-sm font-semibold text-primaria-clara hover:underline"
          >
            {t("verTodas")}
          </Link>
        </nav>
      </aside>

      {itens.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-3">
          {/* A key recomeça a contagem do "Ver mais" ao trocar de fonte */}
          <ListaComVerMais
            key={fonte.id}
            itens={itens}
            rotuloVerMais={t("verMais")}
            classe="grid gap-3 md:grid-cols-2"
            porVez={12}
          />
        </div>
      ) : (
        <p className="rounded-cartao bg-cartao p-4 text-sm text-texto-suave">
          {t("vazio")}
        </p>
      )}
    </div>
  );
}
