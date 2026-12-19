import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { classesDoBotao } from "./ui/Botao";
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
    <div className="flex flex-col gap-[18px]">
      <header className="vidro flex flex-col gap-5 rounded-[26px] border border-luz p-5 md:flex-row md:items-center md:justify-between md:gap-8 md:p-6">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase">
            {t(tipo)}
          </p>
          <h1 className="mt-1.5 mb-2 font-display text-4xl leading-none tracking-tight wrap-break-word md:text-[52px]">
            {nome}
          </h1>
          <p className="max-w-[620px] text-[15px] leading-relaxed text-[#D8D3F2]">
            {t(`descricao.${tipo}.${slug}`)}
          </p>
        </div>
        <dl className="flex shrink-0 gap-3.5">
          {[
            { rotulo: t("publicacoes"), valor: semana.length },
            { rotulo: t("pessoas"), valor: pessoas },
          ].map((item) => (
            <div
              key={item.rotulo}
              className="flex flex-col-reverse rounded-2xl bg-white/5 px-[18px] py-3.5 text-center"
            >
              <dt className="text-[11px] text-texto-suave">{item.rotulo}</dt>
              <dd className="font-display text-[26px] leading-none">
                {item.valor}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-[18px] lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <aside className="flex min-w-0 flex-col gap-4 lg:order-last">
          {comentados.length > 0 && (
            <section className="vidro flex flex-col gap-2 rounded-[20px] border border-luz p-4 md:p-5">
              <h2 className="font-display text-xl">{t("maisComentados")}</h2>
              <ul>
                {comentados.map(([jogo, dados]) => (
                  <li key={jogo}>
                    <Link
                      href={`/jogos/${jogo}`}
                      className="flex min-h-9 items-center justify-between gap-3 text-sm font-semibold hover:text-primaria-clara"
                    >
                      <span className="truncate">{dados.titulo}</span>
                      <span className="rounded-full bg-white/[.08] px-2 py-0.5 text-xs font-bold text-texto-suave">
                        {dados.total}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {catalogo.jogos.length > 0 && (
            <section className="vidro flex flex-col gap-3 rounded-[20px] border border-luz p-4 md:p-5">
              <h2 className="font-display text-xl">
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
                className={classesDoBotao({ variante: "secundario" })}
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
          <h2 className="font-display text-xl">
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
                className="font-semibold text-primaria-clara hover:underline"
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
