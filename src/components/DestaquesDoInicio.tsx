import { classesDoBotao } from "./ui/Botao";
import Image from "next/image";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  buscarEmAlta,
  buscarMaisAvaliados,
  buscarMaisJogadosNoSite,
  urlCapa,
} from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { CarrosselDoInicio, type SlideDoInicio } from "./CarrosselDoInicio";
import { AnelDeNota } from "./AnelDeNota";

// Destaque grande do Início (canvas Aurora): cartão com canto quebrado e degradê.
// Cada destaque define o tamanho do canto em --canto.
const CARTAO_DESTAQUE =
  "relative isolate rounded-[28px] border border-luz bg-(image:--degrade-destaque) text-texto shadow-[0_30px_60px_-30px_rgba(139,92,246,.6)] canto-quebrado";
const CANTO_GRANDE = { "--canto": "40px" } as React.CSSProperties;

type JogoDaLista = {
  id: number;
  title: string;
  slug: string;
  coverImageId: string | null;
};

type JogoDoPodio = JogoDaLista & {
  detalhe: string | null;
  // Nota de 0 a 100: quando existe, o 1º ganha o anel de nota no canto do cartão
  totalRating?: number | null;
};

type CapaDoCartao = { href: string; titulo: string; imagem: string | null };

function capaDeJogo(jogo: {
  slug: string;
  title: string;
  coverImageId: string | null;
}): CapaDoCartao {
  return {
    href: `/jogos/${jogo.slug}`,
    titulo: jogo.title,
    imagem: jogo.coverImageId ? urlCapa(jogo.coverImageId) : null,
  };
}

// Cartão grande do destaque (canvas Aurora): degradê violeta, canto quebrado, anel de
// nota pendurado no canto esquerdo e a capa do jogo saindo pelo topo. Altura fixa de
// 400 px no computador; no celular os blocos empilham.
function CartaoHeroi({
  nota,
  chip,
  selo,
  titulo,
  capa,
  botao,
  children,
}: {
  nota?: number | null;
  chip?: string | null;
  // Rótulo pequeno acima do título (some quando não há)
  selo?: string | null;
  titulo: string;
  capa: CapaDoCartao;
  botao: { href: string; texto: string };
  children?: React.ReactNode;
}) {
  return (
    <article
      style={CANTO_GRANDE}
      className={`${CARTAO_DESTAQUE} flex min-h-[330px] min-w-0 flex-col gap-4 p-5 pt-20 pb-8 lg:h-[400px] lg:flex-1 lg:p-0`}
    >
      {/* Fundo: a capa bem desfocada e uma luz violeta. Fica num quadro de cantos
          redondos porque o recorte do cartão deixa passar o que sai da borda. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 overflow-hidden rounded-[28px]"
      >
        {capa.imagem && (
          <Image
            src={capa.imagem}
            alt=""
            fill
            sizes="100vw"
            className="scale-125 object-cover opacity-20 blur-2xl"
          />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_78%_40%,rgba(183,156,255,.3),transparent_70%)]" />
      </div>

      {nota != null && (
        <div className="absolute -top-9 -left-4 z-10">
          <AnelDeNota nota={nota} tamanho={112} />
        </div>
      )}

      <Link
        href={capa.href}
        className="relative block aspect-[3/4] w-28 shrink-0 self-end rotate-3 overflow-hidden rounded-controle bg-cartao-2 shadow-[0_12px_28px_-8px_rgba(0,0,0,.55),0_0_18px_rgba(183,156,255,.3)] ring-1 ring-white/20 lg:absolute lg:-top-6 lg:right-20 lg:w-52 lg:self-auto"
      >
        {capa.imagem && (
          <Image
            src={capa.imagem}
            alt={capa.titulo}
            fill
            sizes="208px"
            className="object-cover"
          />
        )}
      </Link>

      <div className="flex min-w-0 flex-col items-start gap-2.5 lg:absolute lg:bottom-7 lg:left-8 lg:w-[52%]">
        {/* Selo (ranking, amigos jogando) em cima do nome do jogo */}
        {(selo || chip) && (
          <div className="flex flex-wrap items-center gap-2">
            {selo && <span className="rotulo text-primaria-clara">{selo}</span>}
            {chip && (
              <span className="vidro rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap">
                {chip}
              </span>
            )}
          </div>
        )}
        <h2 className="font-display text-3xl leading-none text-balance lg:text-5xl">
          {titulo}
        </h2>
        {children}
        <Link
          href={botao.href}
          className={classesDoBotao({ variante: "primario", className: "mt-1" })}
        >
          {botao.texto}
        </Link>
      </div>
    </article>
  );
}

// Cartão ao lado do destaque: segundo jogo (ou o desejo mais novo), com o seu anel.
function CartaoLateral({
  nota,
  titulo,
  legenda,
  capa,
  botao,
}: {
  nota?: number | null;
  titulo: string;
  legenda: string;
  capa: CapaDoCartao;
  botao: { href: string; texto: string };
}) {
  return (
    <article className="relative isolate flex min-h-[260px] min-w-0 flex-col justify-end gap-2 rounded-[28px] border border-luz bg-[linear-gradient(130deg,#6c4bff_0%,#b04bff_60%,#ff4d9a_100%)] p-6 pt-24 text-white shadow-[0_30px_60px_-30px_rgba(176,75,255,.6)] xl:h-[400px] xl:w-[360px] xl:shrink-0 xl:p-8 2xl:w-[420px]">
      {nota != null && (
        <div className="absolute -top-9 -left-4 z-10">
          <AnelDeNota nota={nota} tamanho={112} />
        </div>
      )}

      <Link
        href={capa.href}
        className="absolute top-8 right-6 block aspect-[3/4] w-24 -rotate-3 overflow-hidden rounded-controle bg-black/20 shadow-[0_12px_28px_-8px_rgba(0,0,0,.45),0_0_18px_rgba(255,255,255,.25)] ring-1 ring-white/30 sm:w-32 xl:right-7 xl:w-36"
      >
        {capa.imagem && (
          <Image
            src={capa.imagem}
            alt={capa.titulo}
            fill
            sizes="144px"
            className="object-cover"
          />
        )}
      </Link>

      <div className="flex max-w-[64%] flex-col items-start gap-2">
        <h2 className="font-display text-2xl leading-none text-balance xl:text-4xl">
          {titulo}
        </h2>
        <p className="text-sm text-white/85">{legenda}</p>
        <Link
          href={botao.href}
          className={classesDoBotao({ variante: "primario", className: "mt-1" })}
        >
          {botao.texto}
        </Link>
      </div>

    </article>
  );
}

// Ranking em destaque: o 1º no cartão grande, com o 2º e o 3º numa linha de apoio
function Podio({
  selo,
  criterio,
  jogos,
  rotuloDoLink,
}: {
  selo: string;
  criterio: string;
  jogos: JogoDoPodio[];
  rotuloDoLink: string;
}) {
  const [primeiro, ...outros] = jogos;

  return (
    <CartaoHeroi
      nota={primeiro.totalRating}
      chip={selo}
      titulo={primeiro.title}
      capa={{
        href: `/jogos/${primeiro.slug}`,
        titulo: primeiro.title,
        imagem: primeiro.coverImageId ? urlCapa(primeiro.coverImageId) : null,
      }}
      botao={{ href: `/jogos/${primeiro.slug}`, texto: rotuloDoLink }}
    >
      <p className="text-[15px] text-texto/85">
        {primeiro.detalhe && <span className="font-semibold">{primeiro.detalhe} · </span>}
        {criterio}
      </p>
      {outros.length > 0 && (
        <p className="max-w-full truncate text-xs text-texto-suave">
          {outros.map((jogo, i) => `${i + 2}º ${jogo.title}`).join(" · ")}
        </p>
      )}
    </CartaoHeroi>
  );
}

// Faixa do início para quem entrou: um destaque por vez. Se uma fonte falhar, só
// aquele destaque some.
export async function DestaquesDoInicio() {
  // A hora atual só vale depois de ler algo do pedido (Cache Components)
  await connection();
  const t = await getTranslations("InicioDestaques");
  // Os critérios e nomes dos rankings já existem na página inicial
  const tInicio = await getTranslations("Inicio");

  const sessao = await obterSessao();
  const userId = sessao?.user.id;
  const selecaoDoJogo = {
    id: true,
    title: true,
    slug: true,
    coverImageId: true,
    totalRating: true,
  } as const;

  const [emAlta, jogadosAqui, bemAvaliados, jogando, desejo] = await Promise.all([
    buscarEmAlta(3).catch(() => []),
    buscarMaisJogadosNoSite().catch(() => []),
    buscarMaisAvaliados(3).catch(() => []),
    // O jogo que a pessoa está jogando (o mexido mais recentemente) e o desejo mais novo
    userId
      ? prisma.libraryEntry.findFirst({
          where: { userId, status: "PLAYING" },
          orderBy: { statusChangedAt: "desc" },
          select: {
            minutesPlayed: true,
            achievementsUnlocked: true,
            achievementsTotal: true,
            game: { select: selecaoDoJogo },
          },
        })
      : null,
    userId
      ? prisma.libraryEntry.findFirst({
          where: { userId, status: "WANT_TO_PLAY" },
          orderBy: { statusChangedAt: "desc" },
          select: { game: { select: selecaoDoJogo } },
        })
      : null,
  ]);

  // Amigos (quem a pessoa segue) que estão jogando o mesmo jogo
  const amigosJogando =
    userId && jogando
      ? await prisma.libraryEntry.count({
          where: {
            gameId: jogando.game.id,
            status: "PLAYING",
            user: {
              followers: { some: { followerId: userId, status: "ACCEPTED" } },
            },
          },
        })
      : 0;

  const nota = (n: number | null | undefined) =>
    n != null ? t("nota", { nota: Math.round(n) }) : null;

  const slides: SlideDoInicio[] = [];

  // 1º destaque: o jogo que a pessoa está jogando, com o que falta para as conquistas
  if (jogando) {
    const { game, minutesPlayed, achievementsUnlocked, achievementsTotal } = jogando;
    const total = achievementsTotal ?? 0;
    const feitas = achievementsUnlocked ?? 0;
    const faltam = Math.max(0, total - feitas);
    const porcento = total > 0 ? Math.round((feitas / total) * 100) : 0;
    const horas = Math.floor(minutesPlayed / 60);

    slides.push({
      id: "continuar",
      conteudo: (
        <CartaoHeroi
              nota={game.totalRating}
              selo={t("continuarJogando")}
              titulo={game.title}
              chip={amigosJogando > 0 ? t("amigosJogando", { count: amigosJogando }) : null}
              capa={capaDeJogo(game)}
              botao={{ href: `/jogos/${game.slug}`, texto: t("continuarJogando") }}
            >
              {total > 0 ? (
                <div className="flex w-full max-w-sm flex-col gap-1.5">
                  <p className="text-sm text-texto/90">
                    {faltam === 0
                      ? t("conquistasCompletas")
                      : t("faltamConquistas", { count: faltam })}
                  </p>
                  <div className="flex items-center justify-between text-xs text-texto-suave">
                    <span>{t("conquistasFeitas", { feitas, total })}</span>
                    <span>{porcento}%</span>
                  </div>
                  <span
                    role="progressbar"
                    aria-valuenow={porcento}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="block h-1.5 overflow-hidden rounded-full bg-white/20"
                  >
                    <span
                      className="block h-full rounded-full bg-linear-to-r from-primaria-clara to-white shadow-[0_0_10px_var(--primaria-clara)]"
                      style={{ width: `${porcento}%` }}
                    />
                  </span>
                </div>
              ) : (
                <p className="text-sm text-texto/90">{t("vocePassouPor", { jogo: game.title })}</p>
              )}
              {horas > 0 && (
                <p className="text-xs text-texto-suave">{t("horasJogadas", { horas })}</p>
              )}
            </CartaoHeroi>
      ),
    });
  }

  if (emAlta.length > 0) {
    slides.push({
      id: "em-alta",
      conteudo: (
        <Podio
          selo={t("seloEmAlta", { n: 1 })}
          criterio={tInicio("criterioEmAlta")}
          rotuloDoLink={t("verJogo")}
          jogos={emAlta.slice(0, 3).map((j) => ({ ...j, detalhe: nota(j.totalRating) }))}
        />
      ),
    });
  }

  if (jogadosAqui.length > 0) {
    slides.push({
      id: "jogados-aqui",
      conteudo: (
        <Podio
          selo={tInicio("rankSite")}
          criterio={tInicio("criterioSite")}
          rotuloDoLink={t("verJogo")}
          jogos={jogadosAqui.slice(0, 3).map((j) => ({
            ...j,
            detalhe: t("jogando", { count: j.jogando }),
          }))}
        />
      ),
    });
  }

  if (bemAvaliados.length > 0) {
    slides.push({
      id: "bem-avaliados",
      conteudo: (
        <Podio
          selo={tInicio("maisAvaliados")}
          criterio={tInicio("criterioAvaliados")}
          rotuloDoLink={t("verJogo")}
          jogos={bemAvaliados.slice(0, 3).map((j) => ({ ...j, detalhe: nota(j.totalRating) }))}
        />
      ),
    });
  }

  // Cartão do lado: fixo, não gira com o carrossel. O desejo mais novo da pessoa;
  // sem desejos (ou visitante), o jogo mais em alta.
  const lateral = desejo?.game ?? emAlta[0] ?? null;

  return (
    <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
      <div className="min-w-0 xl:flex-1">
        <CarrosselDoInicio
          slides={slides}
          rotulos={{
            titulo: t("titulo"),
            anterior: t("anterior"),
            proximo: t("proximo"),
            pausar: t("pausar"),
            continuar: t("continuar"),
            irPara: t("irPara", { n: "{n}" }),
          }}
        />
      </div>

      {lateral && (
        // O respiro em cima (pt-10) alinha o cartão com os do carrossel, que deixam
        // espaço para o anel de nota
        <div className="pt-10 pl-4 xl:w-[360px] xl:shrink-0 xl:pl-0 2xl:w-[420px]">
          <CartaoLateral
            nota={lateral.totalRating}
            titulo={lateral.title}
            legenda={desejo ? t("novoNosDesejos") : tInicio("emAlta")}
            capa={capaDeJogo(lateral)}
            botao={{ href: `/jogos/${lateral.slug}`, texto: t("verJogo") }}
          />
        </div>
      )}
    </div>
  );
}
