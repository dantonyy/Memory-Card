import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarNoticias, FONTES } from "@/lib/noticias";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { BotaoSeguirFonte } from "./BotaoSeguirFonte";
import { cartoesDeNoticias } from "./cartoesDeNoticias";
import { ListaComVerMais } from "./ListaComVerMais";
import { LogoDaFonte } from "./LogoDaFonte";

export async function PaginaDaFonte({ id }: { id: string }) {
  const fonte = FONTES.find((f) => f.id === id);
  if (!fonte) notFound();

  const [t, locale, todas] = await Promise.all([
    getTranslations("Noticias"),
    getLocale(),
    buscarNoticias(),
  ]);
  const sessao = await obterSessao();
  const seguida = sessao
    ? await prisma.sourceFollow.findUnique({
        where: {
          userId_sourceId: { userId: sessao.user.id, sourceId: fonte.id },
        },
      })
    : null;
  const itens = cartoesDeNoticias(
    todas.filter((noticia) => noticia.fonte === fonte.id),
    { locale, rotuloNovaAba: t("abreEmNovaAba"), linkDaFonte: false },
  );

  // Computador: a fonte na lateral e as matérias à direita. Celular: tudo empilha
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
      <aside className="flex min-w-0 flex-col gap-4">
        <section className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 md:p-6">
          <LogoDaFonte icone={fonte.icone} classe="size-20 rounded-2xl" />
          <h1 className="font-display text-2xl font-bold">{fonte.nome}</h1>
          <p className="text-sm text-texto-suave">
            {t(`descricoes.${fonte.id}`)}
          </p>
          {/* Como em seguir pessoas: o botão só aparece para quem entrou */}
          {sessao && (
            <BotaoSeguirFonte
              key={fonte.id}
              fonteId={fonte.id}
              seguindo={seguida !== null}
            />
          )}
          <a
            href={fonte.site}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center justify-center rounded-full border border-borda px-5 text-sm font-bold"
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
              className="flex min-h-11 items-center gap-2 rounded-full bg-cartao-2 px-4 text-sm font-semibold"
            >
              <LogoDaFonte icone={outra.icone} />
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
