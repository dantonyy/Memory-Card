import { Suspense } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarJogoPorSlug, urlCapa } from "@/lib/jogos";
import { chaveDoTema, enderecoDoTema, type TipoDeTema } from "@/lib/temas";
import { AcaoBiblioteca } from "./AcaoBiblioteca";
import { CapturasDoJogo } from "./CapturasDoJogo";
import { DiscussaoDoJogo } from "./DiscussaoDoJogo";
import { FundoDoJogo } from "./FundoDoJogo";
import { NumerosDoJogoNoSite } from "./NumerosDoJogoNoSite";
import { QuemEstaJogando } from "./QuemEstaJogando";

// Gênero: pílula violeta. Plataforma: pílula de vidro (canvas Aurora)
const classeGenero =
  "inline-flex h-6 items-center rounded-full border border-[rgba(183,156,255,.3)] bg-[rgba(139,92,246,.18)] px-2.5 text-[11px] font-bold whitespace-nowrap text-primaria-clara";
const classePlataforma =
  "vidro inline-flex h-9 items-center rounded-full border border-luz px-4 text-[13px] font-semibold whitespace-nowrap text-texto";

// Gênero ou plataforma com página própria vira link; o resto fica só o nome
function Etiqueta({
  tipo,
  id,
  nome,
  classe,
}: {
  tipo: TipoDeTema;
  id: number;
  nome: string;
  classe: string;
}) {
  const chave = chaveDoTema(tipo, id);
  return (
    <li>
      {chave ? (
        <Link
          href={enderecoDoTema(tipo, chave)}
          className={`${classe} hover:border-primaria-clara`}
        >
          {nome}
        </Link>
      ) : (
        <span className={classe}>{nome}</span>
      )}
    </li>
  );
}

const classeCartao =
  "vidro min-w-0 rounded-[20px] border border-luz bg-fundo/55 p-5";
const classeTitulo = "font-display text-xl";

// Anel da nota (0 a 100 vira 0,0 a 10,0), como no canvas
function AnelDaNota({
  nota,
  texto,
  rotulo,
}: {
  nota: number;
  texto: string;
  rotulo: string;
}) {
  const pct = Math.max(0, Math.min(100, nota));
  return (
    <div
      className="relative h-24 w-24 flex-none md:h-[110px] md:w-[110px]"
      role="img"
      aria-label={rotulo}
    >
      <div
        className="h-full w-full rounded-full"
        style={{
          background: `conic-gradient(var(--color-primaria-clara, #B79CFF) 0 ${pct}%, rgba(255,255,255,.14) ${pct}% 100%)`,
        }}
      />
      <div
        className="absolute inset-[7px] flex items-center justify-center rounded-full font-display text-3xl md:text-[34px]"
        style={{ background: "radial-gradient(circle at 30% 25%,#1d1a45,#0b0a1c)" }}
      >
        {texto}
      </div>
    </div>
  );
}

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

  return (
    <article className="flex flex-col gap-8">
      <Suspense fallback={null}>
        <FundoDoJogo igdbId={jogo.igdbId} capaId={jogo.coverImageId} />
      </Suspense>

      {/* Topo: capa, título e dados; a nota fica no canto */}
      <header className="relative flex flex-col gap-6 md:flex-row md:items-end md:gap-10 md:pt-5">
        {jogo.coverImageId && (
          <div className="canto-quebrado relative mx-auto aspect-[13/18] w-[200px] flex-none overflow-hidden rounded-[22px] border border-luz md:mx-0 md:w-[260px]">
            <Image
              src={urlCapa(jogo.coverImageId)}
              alt=""
              fill
              priority
              sizes="260px"
              className="object-cover"
            />
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col justify-end gap-3.5 [text-shadow:0_2px_14px_rgba(10,9,22,.85)]">
          {jogo.genres.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label={t("generos")}>
              {jogo.genres.map((genero) => (
                <Etiqueta
                  key={genero.id}
                  tipo="genero"
                  id={genero.id}
                  nome={genero.name}
                  classe={`${classeGenero} border`}
                />
              ))}
            </ul>
          )}

          <h1 className="font-display text-4xl leading-none tracking-tight wrap-break-word md:text-[64px]">
            {jogo.title}
          </h1>

          <p className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-texto-suave">
            <span>
              {t("lancamento")}: <b className="text-texto">{lancamento}</b>
            </span>
            {desenvolvedoras.length > 0 && (
              <span>
                {t("desenvolvedora")}:{" "}
                <b className="text-texto">{desenvolvedoras.join(", ")}</b>
              </span>
            )}
            {publicadoras.length > 0 && (
              <span>
                {t("publicadora")}:{" "}
                <b className="text-texto">{publicadoras.join(", ")}</b>
              </span>
            )}
          </p>

          {jogo.platforms.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label={t("plataformas")}>
              {jogo.platforms.map((plataforma) => (
                <Etiqueta
                  key={plataforma.id}
                  tipo="plataforma"
                  id={plataforma.id}
                  nome={plataforma.name}
                  classe={classePlataforma}
                />
              ))}
            </ul>
          )}
        </div>

        {jogo.totalRating != null && (
          <div className="flex flex-col items-center gap-1.5 self-center md:absolute md:-top-1.5 md:right-2 md:self-auto">
            <AnelDaNota
              nota={jogo.totalRating}
              texto={format.number(Math.round(jogo.totalRating) / 10, {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}
              rotulo={`${t("avaliacoes", { count: jogo.totalRatingCount ?? 0 })}`}
            />
            {jogo.totalRatingCount ? (
              <span className="text-xs text-texto-suave">
                {t("avaliacoes", { count: jogo.totalRatingCount })}
              </span>
            ) : null}
          </div>
        )}
      </header>

      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* Coluna da direita no computador; no celular vem primeiro (a ação principal) */}
        <div className="order-1 flex min-w-0 flex-col gap-5 lg:order-2">
          <section aria-labelledby="biblioteca-titulo" className={`${classeCartao} rounded-3xl p-5 md:p-[22px]`}>
            <h2 id="biblioteca-titulo" className={`${classeTitulo} mb-3.5`}>
              {t("minhaBiblioteca")}
            </h2>
            {/* Depende de quem está logado, por isso tem o próprio Suspense */}
            <Suspense
              fallback={
                <div className="h-32 w-full animate-pulse rounded-2xl bg-cartao-2" />
              }
            >
              <AcaoBiblioteca gameId={jogo.id} />
            </Suspense>
          </section>

          <section aria-labelledby="tempo-titulo" className={classeCartao}>
            <h2 id="tempo-titulo" className="font-display mb-3 text-lg">
              {t("tempoParaZerar")}
            </h2>
            {tempos.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2.5">
                {tempos.map((tempo) => (
                  <li
                    key={tempo.chave}
                    className="flex flex-col gap-1 rounded-[14px] bg-white/5 p-3 text-center"
                  >
                    <span className="font-display text-[22px] leading-none">
                      {t("horasAprox", { horas: tempo.horas ?? 0 })}
                    </span>
                    <span className="text-[11px] text-texto-suave">
                      {t(tempo.chave)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-texto-suave">{t("tempoVazio")}</p>
            )}
          </section>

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
        </div>

        <div className="order-2 flex min-w-0 flex-col gap-6 lg:order-1">
          {jogo.summary && (
            <section aria-labelledby="resumo-titulo" className={classeCartao}>
              <h2 id="resumo-titulo" className={`${classeTitulo} mb-2`}>
                {t("sobre")}
              </h2>
              <p className="max-w-3xl text-sm leading-[1.65] whitespace-pre-line text-texto/85">
                {jogo.summary}
              </p>
              <p className="mt-2 text-[11px] text-texto-suave">{t("resumoIngles")}</p>
            </section>
          )}

          {/* Capturas de tela: vêm do IGDB, por isso o próprio Suspense */}
          <Suspense fallback={null}>
            <CapturasDoJogo igdbId={jogo.igdbId} />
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
      </div>
    </article>
  );
}
