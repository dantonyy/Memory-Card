import { Suspense } from "react";
import { Carregando } from "./Carregando";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { definirPrivacidadeDoHistorico } from "@/lib/acoes-privacidade-gacha";
import {
  type ResultadoDoCinco,
  type ResumoDoBanner,
} from "@/lib/gacha-estatisticas";
import {
  BANNERS_DE_ARMA_WUWA,
  chaveDoBannerWuwa,
} from "@/lib/gacha-banners-wuwa";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import {
  calcularSorte,
  carregarDadosGacha,
  resumirCinquenta,
} from "@/lib/gacha-resumo-genshin";
import {
  REGRAS_POR_JOGO,
  chaveDoNome,
  type JogoComHistorico,
} from "@/lib/gacha-regras";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { CadeadoDePrivacidade } from "./CadeadoDePrivacidade";
import { DetalhesGachaGenshin } from "./DetalhesGachaGenshin";
import { IconeDoItem } from "./IconeDoItem";
import { ImportadorDeHistorico } from "./ImportadorDeHistorico";
import { SemHistoricoDoGenshin } from "./SemHistoricoDoGenshin";

const classeDoRotulo =
  "text-xs font-bold tracking-wide text-texto-suave uppercase";

// Verde só para quem ganhou o 50/50, vermelho para quem perdeu; o resto é neutro
const COR_DO_RESULTADO: Record<ResultadoDoCinco, string> = {
  ganhou: "text-menta",
  perdeu: "text-perigo",
  garantido: "text-texto",
  indeterminado: "text-texto-suave",
  "sem-disputa": "text-texto-suave",
};

export async function ResumoGacha({
  params,
  jogo = "GENSHIN",
}: {
  params: Promise<{ usuario: string }>;
  jogo?: JogoComHistorico;
}) {
  const { usuario } = await params;
  const [t, tHistorico, locale, sessao] = await Promise.all([
    getTranslations("PerfilGacha"),
    getTranslations("GachaEstatisticas"),
    getLocale(),
    obterSessao(),
  ]);

  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true },
  });
  // Se a pessoa não existe, o cabeçalho já mostrou o 404.
  if (!dono) return null;

  const souEu = sessao?.user.id === dono.id;

  // Mesma escolha de conta da página de histórico
  const conta = await prisma.gachaAccount.findFirst({
    where: { userId: dono.id, game: jogo },
    orderBy: [
      { historyImportedAt: { sort: "desc", nulls: "last" } },
      { createdAt: "asc" },
    ],
    select: { id: true, historyPublic: true },
  });
  // Visitante só vê se o dono tornou o histórico público
  if (!conta || (!souEu && !conta.historyPublic)) return null;

  const resumo = await carregarDadosGacha(jogo, conta.id);
  if (!resumo) {
    // Conta conectada, mas sem histórico importado: o dono vê como importar
    return souEu ? (
      <SemHistoricoDoGenshin
        accountId={conta.id}
        jogo={NOME_DO_JOGO[jogo]}
        codigoDoJogo={jogo}
      />
    ) : null;
  }
  const { estatisticas: e, icones } = resumo;

  function nomeDoBanner({ tipo, bannerType }: ResumoDoBanner): string {
    if (jogo === "WUWA") {
      const chave = chaveDoBannerWuwa(bannerType);
      return chave ? tHistorico(chave) : tHistorico("bannerPadrao");
    }
    const nome = nomeDoTipo(tipo);
    return REGRAS_POR_JOGO[jogo][bannerType]?.colaboracao
      ? `${nome} · ${tHistorico("colaboracao")}`
      : nome;
  }

  function nomeDoTipo(tipo: ResumoDoBanner["tipo"]): string {
    switch (tipo) {
      case "personagem":
        return jogo === "ZZZ"
          ? tHistorico("canalExclusivo")
          : tHistorico("bannerPersonagem");
      case "arma":
        return jogo === "HSR"
          ? tHistorico("bannerConeDeLuz")
          : jogo === "ZZZ"
            ? tHistorico("canalWEngine")
            : tHistorico("bannerArma");
      case "padrao":
        return jogo === "ZZZ"
          ? tHistorico("canalPadraoZzz")
          : tHistorico("bannerPadrao");
      case "bangboo":
        return tHistorico("canalBangboo");
      default:
        return "";
    }
  }

  function textoDoResultado(resultado: ResultadoDoCinco): string | null {
    switch (resultado) {
      case "ganhou":
        return tHistorico("resultadoGanhou");
      case "perdeu":
        return tHistorico("resultadoPerdeu");
      case "garantido":
        return tHistorico("resultadoGarantido");
      case "indeterminado":
        return tHistorico("resultadoIndeterminado");
      case "sem-disputa":
        return null;
    }
  }

  // Barras de pity: só os banners com pity de 5★ que importam no perfil
  const barras = e.porBanner.flatMap((banner) => {
    const ehDoPerfil =
      banner.tipo === "personagem" ||
      banner.tipo === "arma" ||
      banner.tipo === "padrao";
    if (!ehDoPerfil || banner.pityMaximoCinco === null) return [];
    return [
      {
        chave: banner.bannerType,
        nome: nomeDoBanner(banner),
        atual: banner.pityAtualCinco,
        maximo: banner.pityMaximoCinco,
      },
    ];
  });

  // Último 5★ de todos os banners
  const ultimo =
    e.porBanner
      .flatMap((banner) =>
        banner.cincoEstrelas.map((cinco) => ({ ...cinco, banner })),
      )
      .sort((a, b) => b.pulledAt.getTime() - a.pulledAt.getTime())[0] ?? null;

  let blocoDoUltimo = null;
  if (ultimo) {
    const nomeDoItem = ultimo.nome ?? ultimo.itemId;
    const dados = icones.get(chaveDoNome(nomeDoItem));
    const dias = Math.max(
      0,
      Math.floor((Date.now() - ultimo.pulledAt.getTime()) / 86_400_000),
    );
    const relativo = new Intl.RelativeTimeFormat(locale, {
      numeric: "auto",
    }).format(-dias, "day");
    const resultado = textoDoResultado(ultimo.resultado);

    blocoDoUltimo = (
      <div className="flex items-center gap-3">
        <IconeDoItem
          nome={nomeDoItem}
          iconPath={dados?.iconPath ?? null}
          raridade={5}
          tipo={
            dados?.itemType ??
            (ultimo.banner.tipo === "arma" ||
            (jogo === "WUWA" &&
              BANNERS_DE_ARMA_WUWA.has(ultimo.banner.bannerType))
              ? "Weapon"
              : "Character")
          }
          tamanho="medio"
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold">{nomeDoItem}</span>
          <span className="text-xs text-texto-suave">
            {[relativo, nomeDoBanner(ultimo.banner)]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <span className="text-xs text-texto-suave">
            {resultado && (
              <>
                <span
                  className={`font-semibold ${COR_DO_RESULTADO[ultimo.resultado]}`}
                >
                  {resultado}
                </span>
                {" · "}
              </>
            )}
            {tHistorico("noDesejo", { n: ultimo.pity })}
          </span>
        </div>
      </div>
    );
  }

  const personagem = e.porBanner.find((b) => b.tipo === "personagem");
  const { ganhos, perdidos, taxa } = resumirCinquenta(personagem);
  // "Sua sorte" é só do dono
  const sorte = souEu ? calcularSorte(personagem) : null;
  const formatarNumero = (valor: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(valor);

  return (
    <section className="flex flex-col gap-4">
      {sorte && (
        <div className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 shadow-suave md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold">
              {t("sorteTituloJogo", { jogo: NOME_DO_JOGO[jogo] })}
            </h3>
            <span className="flex items-center gap-1.5 text-xs text-texto-suave">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="4" y="11" width="16" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 018 0v3" />
              </svg>
              {t("sorteSoVoce")}
            </span>
          </div>

          <p className="text-[15px] leading-relaxed">
            {sorte.destaque === null
              ? t.rich("sorteTextoSimples", {
                  media: formatarNumero(sorte.media),
                  b: (trechos) => (
                    <b className="font-display text-nota">{trechos}</b>
                  ),
                })
              : t.rich("sorteTexto", {
                  media: formatarNumero(sorte.media),
                  destaque: formatarNumero(sorte.destaque),
                  b: (trechos) => (
                    <b className="font-display text-nota">{trechos}</b>
                  ),
                })}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-5 rounded-cartao bg-cartao p-4 shadow-suave md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-xl font-bold">
            {NOME_DO_JOGO[jogo]}
          </h3>
          <div className="flex flex-wrap items-center gap-4">
            {jogo !== "ZZZ" && jogo !== "WUWA" && (
              <Link
                href={{ pathname: "/banners", query: { jogo } }}
                className="text-sm font-semibold text-primaria"
              >
                {t("verBanners")}
              </Link>
            )}
            {souEu && (
              <CadeadoDePrivacidade
                publico={conta.historyPublic}
                acao={definirPrivacidadeDoHistorico.bind(null, conta.id)}
                rotulo={NOME_DO_JOGO[jogo]}
              />
            )}
            <Link
              href={`/u/${usuario}/gacha/${jogo.toLowerCase()}`}
              className="text-sm font-semibold text-primaria"
            >
              {t("verHistorico")}
            </Link>
          </div>
        </div>

        {barras.length > 0 && (
          <div className="flex flex-col gap-3">
            <p className={classeDoRotulo}>{t("pityAtual")}</p>
            <div className="grid gap-3 md:grid-cols-3">
              {barras.map((barra) => {
                const largura =
                  barra.maximo > 0
                    ? Math.min(100, (barra.atual / barra.maximo) * 100)
                    : 0;
                return (
                  <div key={barra.chave} className="flex flex-col gap-1">
                    <div className="flex items-baseline justify-between text-sm">
                      <span>{barra.nome}</span>
                      <span className="font-display font-bold">
                        {barra.atual} / {barra.maximo}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={barra.nome}
                      aria-valuemin={0}
                      aria-valuemax={barra.maximo}
                      aria-valuenow={Math.min(barra.atual, barra.maximo)}
                      className="h-3 overflow-hidden rounded-full bg-cartao-2"
                    >
                      <div
                        className="h-full rounded-full bg-primaria"
                        style={{ width: `${largura}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {personagem?.garantidoAgora === true && (
              <p className="text-xs font-semibold text-texto-suave">
                {tHistorico("garantidoSim")}
              </p>
            )}
          </div>
        )}

        <div className="grid gap-4 border-t border-borda pt-4 md:grid-cols-2 md:items-center">
          <div className="flex flex-col gap-2">
            <p className={classeDoRotulo}>{t("ultimoCinco")}</p>
            {blocoDoUltimo ?? (
              <p className="text-sm text-texto-suave">{t("semCinco")}</p>
            )}
          </div>

          {personagem && (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-cartao-2 p-3">
                  <p className="font-display text-2xl font-bold">{ganhos}</p>
                  <p className="text-xs text-texto-suave">{t("ganhos")}</p>
                </div>
                <div className="rounded-xl bg-cartao-2 p-3">
                  <p className="font-display text-2xl font-bold">{perdidos}</p>
                  <p className="text-xs text-texto-suave">{t("perdidos")}</p>
                </div>
                <div className="rounded-xl bg-cartao-2 p-3">
                  <p className="font-display text-2xl font-bold">
                    {taxa === null ? "—" : `${taxa}%`}
                  </p>
                  <p className="text-xs text-texto-suave">{t("vitoria")}</p>
                </div>
              </div>
              <p className="text-xs text-texto-suave">{t("ajuda5050")}</p>
            </div>
          )}
        </div>

        {/* Quem já tem histórico também traz os saltos novos por aqui */}
        {souEu && <ImportadorDeHistorico accountId={conta.id} jogo={jogo} />}
      </div>
      <details className="group flex flex-col gap-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-cartao bg-cartao p-4 shadow-suave md:px-6 [&::-webkit-details-marker]:hidden">
          <span className="flex flex-col">
            <span className="font-display text-lg font-bold">
              {t("detalhesTitulo")}
            </span>
            <span className="text-xs text-texto-suave">
              {t("detalhesAjuda")}
            </span>
          </span>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0 transition-transform group-open:rotate-180"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </summary>
        <Suspense
          fallback={
            <Carregando />
          }
        >
          <DetalhesGachaGenshin contaId={conta.id} jogo={jogo} />
        </Suspense>
      </details>
    </section>
  );
}
