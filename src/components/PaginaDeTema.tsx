import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehModerador } from "@/lib/admin";
import { buscarPostagens, filtroDeVisibilidade } from "@/lib/buscar-postagens";
import {
  buscarCatalogo,
  lerGenero,
  lerPlataforma,
  montarUrl,
  type Filtros,
} from "@/lib/catalogo";
import { prisma } from "@/lib/prisma";
import { rotulosDoFiltro } from "@/lib/rotulos-do-filtro";
import { obterSessao } from "@/lib/sessao";
import { filtroDoTema, idDoTema, type TipoDeTema } from "@/lib/temas";
import { CartaoJogo } from "./CartaoJogo";
import { FiltroPorTag } from "./FiltroPorTag";
import { itensDasPostagens } from "./itensDasPostagens";
import { NovaPostagem } from "./NovaPostagem";

const UMA_SEMANA = 7 * 24 * 60 * 60 * 1000;

export async function PaginaDeTema({
  tipo,
  params,
}: {
  tipo: TipoDeTema;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const id = idDoTema(tipo, slug);
  if (id === null) notFound();

  const sessao = await obterSessao();
  const meuId = sessao?.user.id ?? null;
  const tema = filtroDoTema(tipo, id);
  // Os mesmos filtros da página Jogos, só com este gênero ou plataforma
  const filtros: Filtros = {
    busca: "",
    ordem: "populares",
    pagina: 1,
    genero: tipo === "genero" ? lerGenero(slug) : undefined,
    plataforma: tipo === "plataforma" ? lerPlataforma(slug) : undefined,
  };
  // Depois da sessão (dado dinâmico), para o Cache Components aceitar o "agora"
  const desde = new Date(Date.now() - UMA_SEMANA);

  const [t, tCatalogo, tComunidade, postagens, moderador, semana, catalogo] =
    await Promise.all([
      getTranslations("Temas"),
      getTranslations("Catalogo"),
      getTranslations("Comunidade"),
      buscarPostagens(meuId, { AND: [tema] }, 100),
      ehModerador(),
      prisma.post.findMany({
        where: {
          AND: [tema, filtroDeVisibilidade(meuId)],
          createdAt: { gte: desde },
        },
        select: {
          authorId: true,
          game: { select: { title: true, slug: true } },
          replies: { where: { hiddenAt: null }, select: { authorId: true } },
        },
      }),
      buscarCatalogo(filtros),
    ]);
  const itens = await itensDasPostagens(postagens, { meuId, moderador });
  const rotulos = await rotulosDoFiltro();

  const pessoas = new Set(
    semana.flatMap((post) => [
      post.authorId,
      ...post.replies.map((resposta) => resposta.authorId),
    ]),
  ).size;
  const contagem = new Map<string, { titulo: string; total: number }>();
  for (const { game } of semana) {
    if (!game) continue;
    const atual = contagem.get(game.slug);
    contagem.set(game.slug, {
      titulo: game.title,
      total: (atual?.total ?? 0) + 1,
    });
  }
  const comentados = [...contagem]
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 5);

  const nome = tCatalogo(
    `${tipo === "genero" ? "generos" : "plataformas"}.${slug}`,
  );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2 rounded-cartao bg-cartao p-4 md:p-6">
        <p className="text-xs font-bold text-primaria-clara">{t(tipo)}</p>
        <h1 className="font-display text-3xl font-bold wrap-break-word">
          {nome}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-texto-suave">
          {t(`descricao.${tipo}.${slug}`)}
        </p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <aside className="flex min-w-0 flex-col gap-4 lg:order-last">
          <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4">
            <h2 className="font-display text-lg font-bold">{t("semana")}</h2>
            <dl className="grid grid-cols-2 gap-2">
              {[
                { rotulo: t("publicacoes"), valor: semana.length },
                { rotulo: t("pessoas"), valor: pessoas },
              ].map((item) => (
                <div
                  key={item.rotulo}
                  className="flex flex-col-reverse rounded-xl bg-cartao-2 px-3 py-2"
                >
                  <dt className="text-xs text-texto-suave">{item.rotulo}</dt>
                  <dd className="font-display text-2xl font-bold">
                    {item.valor}
                  </dd>
                </div>
              ))}
            </dl>
            {comentados.length > 0 && (
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-bold">{t("maisComentados")}</h3>
                <ul>
                  {comentados.map(([jogo, dados]) => (
                    <li key={jogo}>
                      <Link
                        href={`/jogos/${jogo}`}
                        className="flex min-h-9 items-center justify-between gap-3 text-sm hover:underline"
                      >
                        <span className="truncate">{dados.titulo}</span>
                        <span className="text-texto-suave">{dados.total}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {catalogo.jogos.length > 0 && (
            <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4">
              <h2 className="font-display text-lg font-bold">
                {t("jogos", { total: catalogo.total })}
              </h2>
              <ul className="grid grid-cols-3 gap-2">
                {catalogo.jogos.slice(0, 6).map((jogo) => (
                  <li key={jogo.id}>
                    <CartaoJogo jogo={jogo} />
                  </li>
                ))}
              </ul>
              <Link
                href={montarUrl(filtros)}
                className="flex min-h-11 items-center justify-center rounded-full bg-cartao-2 text-sm font-bold"
              >
                {t("verMais")}
              </Link>
            </section>
          )}
        </aside>

        <section
          aria-label={tComunidade("discussao")}
          className="flex min-w-0 flex-col gap-3"
        >
          <h2 className="font-display text-xl font-bold">
            {tComunidade("discussao")}
          </h2>
          {sessao ? (
            <NovaPostagem
              key={slug}
              generoFixo={tipo === "genero" ? slug : undefined}
              plataformaFixa={tipo === "plataforma" ? slug : undefined}
            />
          ) : (
            <p className="text-sm text-texto-suave">
              {tComunidade("entrarParaPublicar")}{" "}
              <Link
                href="/entrar"
                className="font-semibold text-primaria-clara underline"
              >
                {tComunidade("entrar")}
              </Link>
            </p>
          )}
          <FiltroPorTag
            itens={itens}
            rotulos={rotulos}
            vazio={t("vazio")}
            rotuloVerMais={tComunidade("verMais")}
          />
        </section>
      </div>
    </div>
  );
}
