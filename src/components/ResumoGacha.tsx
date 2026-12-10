import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { definirPrivacidadeDoHistorico } from "@/lib/acoes-privacidade-gacha";
import { buscarItensPadrao } from "@/lib/gacha-catalogo";
import {
  calcularEstatisticasDoGenshin,
  type ResultadoDoCinco,
  type ResumoDoBanner,
} from "@/lib/gacha-estatisticas";
import { buscarIconesDoCatalogo } from "@/lib/gacha-icones";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { chaveDoNome } from "@/lib/gacha-regras";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { CadeadoDePrivacidade } from "./CadeadoDePrivacidade";
import { DetalhesGachaGenshin } from "./DetalhesGachaGenshin";
import { IconeDoItem } from "./IconeDoItem";

const classeDoRotulo =
  "text-xs font-bold tracking-wide text-texto-suave uppercase";

export async function ResumoGacha({
  params,
}: {
  params: Promise<{ usuario: string }>;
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
    where: { userId: dono.id, game: "GENSHIN" },
    orderBy: [
      { historyImportedAt: { sort: "desc", nulls: "last" } },
      { createdAt: "asc" },
    ],
    select: { id: true, historyPublic: true },
  });
  // Visitante só vê se o dono tornou o histórico público
  if (!conta || (!souEu && !conta.historyPublic)) return null;

  const [pulls, itensPadrao, icones] = await Promise.all([
    prisma.gachaPull.findMany({
      where: { accountId: conta.id },
      select: {
        recordId: true,
        bannerType: true,
        itemId: true,
        name: true,
        itemType: true,
        rarity: true,
        pulledAt: true,
      },
    }),
    buscarItensPadrao("GENSHIN"),
    buscarIconesDoCatalogo("GENSHIN"),
  ]);
  if (pulls.length === 0) return null;

  const e = calcularEstatisticasDoGenshin(pulls, itensPadrao);

  function nomeDoBanner(tipo: ResumoDoBanner["tipo"]): string {
    switch (tipo) {
      case "personagem":
        return tHistorico("bannerPersonagem");
      case "arma":
        return tHistorico("bannerArma");
      case "padrao":
        return tHistorico("bannerPadrao");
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
        nome: nomeDoBanner(banner.tipo),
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
            (ultimo.banner.tipo === "arma" ? "Weapon" : "Character")
          }
          tamanho="medio"
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold">{nomeDoItem}</span>
          <span className="text-xs text-texto-suave">
            {[relativo, nomeDoBanner(ultimo.banner.tipo)]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {resultado && (
            <span className="text-xs font-semibold text-menta">
              {resultado}
            </span>
          )}
        </div>
      </div>
    );
  }

  // 50/50 do banner de personagem (o de arma tem outra regra)
  const personagem = e.porBanner.find((b) => b.tipo === "personagem");
  const ganhos = personagem?.ganhos5050 ?? 0;
  const perdidos = personagem?.perdidos5050 ?? 0;
  const decididos = ganhos + perdidos;
  const taxa = decididos === 0 ? null : Math.round((ganhos / decididos) * 100);

  // "Sua sorte" (só o dono vê): médias do banner de personagem.
  // O contador em andamento (pity atual) fica de fora, porque ainda não terminou.
  let sorte: { media: number; destaque: number | null } | null = null;
  if (souEu && personagem && personagem.mediaPorCinco !== null) {
    const cincos = [...personagem.cincoEstrelas].sort(
      (a, b) => a.pulledAt.getTime() - b.pulledAt.getTime(),
    );
    let acumulado = 0;
    let destaques = 0;
    let desejosDosDestaques = 0;
    for (const cinco of cincos) {
      acumulado += cinco.pity;
      // Perdeu o 50/50: o contador segue até o destaque vir
      if (cinco.resultado === "perdeu") continue;
      destaques += 1;
      desejosDosDestaques += acumulado;
      acumulado = 0;
    }
    sorte = {
      media: personagem.mediaPorCinco,
      destaque: destaques > 0 ? desejosDosDestaques / destaques : null,
    };
  }
  const formatarNumero = (valor: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(valor);

  return (
    <section className="flex flex-col gap-4">
      {sorte && (
        <div className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 shadow-suave md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold">
              {t("sorteTituloJogo", { jogo: NOME_DO_JOGO.GENSHIN })}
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
            {NOME_DO_JOGO.GENSHIN}
          </h3>
          <div className="flex flex-wrap items-center gap-4">
            {souEu && (
              <CadeadoDePrivacidade
                publico={conta.historyPublic}
                acao={definirPrivacidadeDoHistorico.bind(null, conta.id)}
                rotulo={NOME_DO_JOGO.GENSHIN}
              />
            )}
            <Link
              href={`/u/${usuario}/gacha/genshin`}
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
            <div
              aria-hidden="true"
              className="h-64 animate-pulse rounded-cartao bg-cartao"
            />
          }
        >
          <DetalhesGachaGenshin contaId={conta.id} />
        </Suspense>
      </details>
    </section>
  );
}
