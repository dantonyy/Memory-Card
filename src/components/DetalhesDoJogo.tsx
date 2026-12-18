import { Suspense } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarJogoPorSlug, urlCapa } from "@/lib/jogos";
import { chaveDoTema, enderecoDoTema, type TipoDeTema } from "@/lib/temas";
import { AcaoBiblioteca } from "./AcaoBiblioteca";
import { ChipNota } from "./ChipNota";
import { DiscussaoDoJogo } from "./DiscussaoDoJogo";
import { FundoDoJogo } from "./FundoDoJogo";
import { NumerosDoJogoNoSite } from "./NumerosDoJogoNoSite";
import { QuemEstaJogando } from "./QuemEstaJogando";

const classeEtiqueta =
  "rounded-full bg-cartao-2 px-3 py-1 text-sm font-semibold text-texto";

// Gênero ou plataforma com página própria vira link; o resto fica só o nome
function Etiqueta({
  tipo,
  id,
  nome,
}: {
  tipo: TipoDeTema;
  id: number;
  nome: string;
}) {
  const chave = chaveDoTema(tipo, id);
  return (
    <li>
      {chave ? (
        <Link
          href={enderecoDoTema(tipo, chave)}
          className={`${classeEtiqueta} flex min-h-9 items-center underline decoration-borda underline-offset-4 hover:decoration-current`}
        >
          {nome}
        </Link>
      ) : (
        <span className={`${classeEtiqueta} flex min-h-9 items-center`}>
          {nome}
        </span>
      )}
    </li>
  );
}

// Cartões levemente transparentes, para a arte do fundo aparecer atrás
const classeCartao = "rounded-cartao bg-cartao/85 p-4 backdrop-blur-md md:p-6";
const classeTitulo = "font-display text-lg font-bold";

export async function DetalhesDoJogo({ slug }: { slug: string }) {
  const t = await getTranslations("Jogo");
  const format = await getFormatter();
  const jogo = await buscarJogoPorSlug(slug);

  if (!jogo) notFound();

  // UTC para o dia não voltar um para trás no horário do Brasil
  const lancamento = jogo.releasedAt
    ? format.dateTime(jogo.releasedAt, { dateStyle: "long", timeZone: "UTC" })
    : t("semData");

  const desenvolvedoras = jogo.companies
    .filter((c) => c.developer)
    .map((c) => c.company.name);
  const publicadoras = jogo.companies
    .filter((c) => c.publisher)
    .map((c) => c.company.name);

  // Tempo para zerar: vem em segundos, mostramos em horas com uma casa
  const emHoras = (segundos: number | null) =>
    segundos ? Math.round((segundos / 3600) * 10) / 10 : null;
  const tempos = [
    { chave: "ritmoRapido", horas: emHoras(jogo.timeToBeatHastily) },
    { chave: "ritmoNormal", horas: emHoras(jogo.timeToBeatNormally) },
    { chave: "ritmoCompleto", horas: emHoras(jogo.timeToBeatCompletely) },
  ].filter((tempo) => tempo.horas !== null);

  // Computador: lateral (capa e seu registro) à esquerda, informações à direita.
  // Celular: título, depois o registro, depois o resto.
  return (
    <article className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:grid-rows-[auto_1fr] xl:grid-cols-[380px_minmax(0,1fr)]">
      <Suspense fallback={null}>
        <FundoDoJogo igdbId={jogo.igdbId} capaId={jogo.coverImageId} />
      </Suspense>

      <header className={`${classeCartao} flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-1`}>
        <h1 className="font-display text-3xl leading-tight font-bold wrap-break-word md:text-4xl">
          {jogo.title}
        </h1>

        <p className="text-sm font-semibold text-texto-suave">
          {t("lancamento")}: {lancamento}
        </p>

        {jogo.genres.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-texto-suave">
              {t("generos")}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {jogo.genres.map((genero) => (
                <Etiqueta
                  key={genero.id}
                  tipo="genero"
                  id={genero.id}
                  nome={genero.name}
                />
              ))}
            </ul>
          </div>
        )}

        {jogo.platforms.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-texto-suave">
              {t("plataformas")}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {jogo.platforms.map((plataforma) => (
                <Etiqueta
                  key={plataforma.id}
                  tipo="plataforma"
                  id={plataforma.id}
                  nome={plataforma.name}
                />
              ))}
            </ul>
          </div>
        )}
      </header>

      <aside className={`${classeCartao} flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-span-2 lg:row-start-1`}>
        {jogo.coverImageId && (
          <Image
            src={urlCapa(jogo.coverImageId)}
            alt=""
            width={264}
            height={374}
            priority
            className="mx-auto h-auto w-44 rounded-xl lg:w-full lg:max-w-[264px]"
          />
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-semibold">
          {jogo.totalRating != null && <ChipNota nota={jogo.totalRating} />}
          {jogo.totalRatingCount ? (
            <span className="text-texto-suave">
              {t("avaliacoes", { count: jogo.totalRatingCount })}
            </span>
          ) : null}
        </div>

        {/* Depende de quem está logado, por isso tem o próprio Suspense */}
        <section
          aria-labelledby="biblioteca-titulo"
          className="flex flex-col gap-4 border-t border-borda pt-4"
        >
          <h2 id="biblioteca-titulo" className={classeTitulo}>
            {t("minhaBiblioteca")}
          </h2>
          <Suspense
            fallback={
              <div className="h-32 w-full animate-pulse rounded-2xl bg-cartao-2" />
            }
          >
            <AcaoBiblioteca gameId={jogo.id} />
          </Suspense>
        </section>
      </aside>

      <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-2">
        {/* Resumo */}
        {jogo.summary && (
          <section aria-labelledby="resumo-titulo" className={classeCartao}>
            <h2 id="resumo-titulo" className={classeTitulo}>
              {t("sobre")}
            </h2>
            <p className="mt-3 max-w-3xl leading-relaxed whitespace-pre-line">
              {jogo.summary}
            </p>
            <p className="mt-3 text-xs text-texto-suave">{t("resumoIngles")}</p>
          </section>
        )}

        <div className="grid items-start gap-6 md:grid-cols-2">
          {/* Tempo para zerar */}
          <section
            aria-labelledby="tempo-titulo"
            className={classeCartao}
          >
            <h2 id="tempo-titulo" className={classeTitulo}>
              {t("tempoParaZerar")}
            </h2>

            {tempos.length > 0 ? (
              <ul className="mt-3 grid grid-cols-3 gap-3">
                {tempos.map((tempo) => (
                  <li
                    key={tempo.chave}
                    className="flex flex-col gap-1 rounded-xl bg-cartao-2 p-3"
                  >
                    <span className="font-display text-xl leading-none">
                      {t("horasAprox", { horas: tempo.horas ?? 0 })}
                    </span>
                    <span className="text-xs text-texto-suave">
                      {t(tempo.chave)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-texto-suave">{t("tempoVazio")}</p>
            )}
          </section>

          {/* Quem fez */}
          {(desenvolvedoras.length > 0 || publicadoras.length > 0) && (
            <section
              aria-labelledby="empresas-titulo"
              className={classeCartao}
            >
              <h2 id="empresas-titulo" className={classeTitulo}>
                {t("empresas")}
              </h2>
              <dl className="mt-3 flex flex-col gap-3 text-sm">
                {desenvolvedoras.length > 0 && (
                  <div>
                    <dt className="text-texto-suave">{t("desenvolvedora")}</dt>
                    <dd className="font-semibold">
                      {desenvolvedoras.join(", ")}
                    </dd>
                  </div>
                )}
                {publicadoras.length > 0 && (
                  <div>
                    <dt className="text-texto-suave">{t("publicadora")}</dt>
                    <dd className="font-semibold">{publicadoras.join(", ")}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}
        </div>

        {/* Quem está jogando: lê o banco, por isso tem o próprio Suspense */}
        <Suspense
          fallback={
            <div className="h-28 animate-pulse rounded-cartao bg-cartao" />
          }
        >
          <QuemEstaJogando gameId={jogo.id} />
        </Suspense>

        {/* Números do jogo no site (só totais) */}
        <Suspense
          fallback={
            <div className="h-28 animate-pulse rounded-cartao bg-cartao" />
          }
        >
          <NumerosDoJogoNoSite gameId={jogo.id} />
        </Suspense>

        {/* O que estão falando sobre este jogo */}
        <Suspense
          fallback={
            <div className="h-40 animate-pulse rounded-cartao bg-cartao" />
          }
        >
          <DiscussaoDoJogo gameId={jogo.id} />
        </Suspense>

      {/* Fonte dos dados (o IGDB pede essa atribuição) */}
      <p className="text-xs text-texto-suave">
        {t("fonte")}{" "}
        {jogo.igdbUrl ? (
          <a
            href={jogo.igdbUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primaria-clara underline"
          >
            {t("verNoIgdb")}
          </a>
        ) : (
          "IGDB"
        )}
      </p>
      </div>
    </article>
  );
}
