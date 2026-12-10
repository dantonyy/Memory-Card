import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CadeadoDePrivacidade } from "@/components/CadeadoDePrivacidade";
import { IconeDoItem } from "@/components/IconeDoItem";
import { ListaComModal } from "@/components/ListaComModal";
import { Link } from "@/i18n/navigation";
import { definirPrivacidadeDoHistorico } from "@/lib/acoes-privacidade-gacha";
import { buscarItensPadrao } from "@/lib/gacha-catalogo";
import { chaveDoNome } from "@/lib/gacha-regras";
import {
  calcularEstatisticasDoGenshin,
  type ResultadoDoCinco,
  type ResumoDoBanner,
} from "@/lib/gacha-estatisticas";
import { buscarIconesDoCatalogo } from "@/lib/gacha-icones";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// A cada quantos desejos sem 4★ (ou 5★) o próximo 4★ é garantido
const PITY_DO_QUATRO = 10;

const classeDoCartao =
  "flex flex-col gap-3 rounded-cartao bg-cartao p-4 shadow-suave";
const classeDoRotulo =
  "text-xs font-bold tracking-wide text-texto-suave uppercase";

function CartaoDeNumero({
  rotulo,
  valor,
  ajuda,
}: {
  rotulo: string;
  valor: string;
  ajuda: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-cartao bg-cartao p-4 shadow-suave">
      <p className={classeDoRotulo}>{rotulo}</p>
      <p className="font-display text-3xl leading-tight font-bold">{valor}</p>
      <p className="text-xs text-texto-suave">{ajuda}</p>
    </div>
  );
}

function BarraDePity({
  rotulo,
  atual,
  maximo,
  ajuda,
}: {
  rotulo: string;
  atual: number;
  maximo: number;
  ajuda: string;
}) {
  const largura = maximo > 0 ? Math.min(100, (atual / maximo) * 100) : 0;
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-semibold">{rotulo}</p>
      <div
        role="progressbar"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={maximo}
        aria-valuenow={Math.min(atual, maximo)}
        className="h-3 overflow-hidden rounded-full bg-cartao-2"
      >
        <div
          className="h-full rounded-full bg-primaria"
          style={{ width: `${largura}%` }}
        />
      </div>
      <p className="text-xs text-texto-suave">{ajuda}</p>
    </div>
  );
}

export async function EstatisticasGacha({
  params,
}: {
  params: Promise<{ usuario: string; jogo: string }>;
}) {
  const { usuario, jogo } = await params;
  // Por enquanto só o Genshin tem importador e cálculos
  if (jogo !== "genshin") notFound();

  const [t, locale, sessao] = await Promise.all([
    getTranslations("GachaEstatisticas"),
    getLocale(),
    obterSessao(),
  ]);

  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true },
  });
  if (!dono) notFound();

  const souEu = sessao?.user.id === dono.id;

  // A conta de Genshin com histórico mais recente (ou a mais antiga, se nenhuma tem)
  const conta = await prisma.gachaAccount.findFirst({
    where: { userId: dono.id, game: "GENSHIN" },
    orderBy: [
      { historyImportedAt: { sort: "desc", nulls: "last" } },
      { createdAt: "asc" },
    ],
    select: {
      id: true,
      uid: true,
      nickname: true,
      historyPublic: true,
    },
  });
  // Visitante só vê se o dono tornou o histórico público (senão nem revela que existe)
  if (!conta || (!souEu && !conta.historyPublic)) notFound();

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

  const numero = new Intl.NumberFormat(locale);
  const decimal = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const porcento = (parte: number, total: number) =>
    decimal.format(total === 0 ? 0 : (parte / total) * 100);
  const formatarData = (data: Date) =>
    data.toLocaleDateString(locale, { dateStyle: "medium" });

  // Ícone do item pelo nome. Se o catálogo não tiver, vira a inicial do nome.
  // tipoPadrao só vale quando o catálogo não conhece o item.
  function iconeDe(nome: string, raridade: number, tipoPadrao: string) {
    const dados = icones.get(chaveDoNome(nome));
    return (
      <IconeDoItem
        nome={nome}
        iconPath={dados?.iconPath ?? null}
        raridade={raridade}
        tipo={
          dados?.itemType ?? (tipoPadrao === "Weapon" ? "Weapon" : "Character")
        }
      />
    );
  }

  function nomeDoBanner(tipo: ResumoDoBanner["tipo"]): string {
    switch (tipo) {
      case "personagem":
        return t("bannerPersonagem");
      case "arma":
        return t("bannerArma");
      case "padrao":
        return t("bannerPadrao");
      case "cronicas":
        return t("bannerCronicas");
      case "iniciante":
        return t("bannerIniciante");
    }
  }

  function textoDoResultado(resultado: ResultadoDoCinco): string | null {
    switch (resultado) {
      case "ganhou":
        return t("resultadoGanhou");
      case "perdeu":
        return t("resultadoPerdeu");
      case "garantido":
        return t("resultadoGarantido");
      case "indeterminado":
        return t("resultadoIndeterminado");
      case "sem-disputa":
        return null;
    }
  }

  const cabecalho = (
    <header className="flex flex-col gap-2">
      <Link
        href={`/u/${usuario}`}
        className="text-sm font-semibold text-texto-suave"
      >
        {`← ${t("voltar")}`}
      </Link>
      <h1 className="font-display text-3xl leading-tight font-bold">
        {t("titulo")}
      </h1>
      <p className="text-sm text-texto-suave">
        {t("subtitulo", {
          jogo: NOME_DO_JOGO.GENSHIN,
          conta: conta.nickname ?? conta.uid,
        })}
      </p>
      {souEu && (
        <>
          <p className="text-xs text-texto-suave">
            {conta.historyPublic ? t("avisoPublico") : t("avisoPrivado")}
          </p>
          <CadeadoDePrivacidade
            publico={conta.historyPublic}
            acao={definirPrivacidadeDoHistorico.bind(null, conta.id)}
            rotulo={NOME_DO_JOGO.GENSHIN}
          />
        </>
      )}
    </header>
  );

  if (pulls.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {cabecalho}
        <p className="text-sm text-texto-suave">
          {souEu
            ? `${t("semHistorico")} ${t("semHistoricoDono")}`
            : t("semHistorico")}
        </p>
      </div>
    );
  }

  const e = calcularEstatisticasDoGenshin(pulls, itensPadrao);
  const total = e.total;
  // Só 4★ e 5★ entram nas estatísticas: os 3★ são comuns demais
  const soma = (campo: "quatro" | "cinco") =>
    e.porBanner.reduce((acumulado, banner) => acumulado + banner[campo], 0);
  const quatro = soma("quatro");
  const cinco = soma("cinco");

  // A API do jogo só devolve ~6 meses e nunca traz o banner de iniciante (100).
  // Se há desejos desse banner, o histórico veio completo (ex.: importação do
  // paimon.moe) e o primeiro trecho de pity é confiável.
  const historicoCompleto = pulls.some((p) => p.bannerType === "100");

  // A coleção também só considera 4★ e 5★ (senão as armas 3★ repetidas dominam)
  const colecao = e.colecao.filter((i) => i.rarity >= 4);
  const personagens = colecao.filter((i) => i.tipoDoItem === "Character");
  const armas = colecao.filter((i) => i.tipoDoItem === "Weapon");
  const maisConstelacoes = personagens[0]?.extras ? personagens[0] : null;
  const maisRefinamentos = armas[0]?.extras ? armas[0] : null;
  // Todos os itens repetidos: a lista mostra 5 e o modal mostra o resto
  const repetidos = colecao.filter((i) => i.extras > 0);

  const nomeDoBannerPorTipo = new Map(
    e.porBanner.map((b) => [b.bannerType, nomeDoBanner(b.tipo)]),
  );
  // No banner de armas o item é arma; nos demais, o catálogo decide
  const tipoDoItemPorBanner = new Map(
    e.porBanner.map((b) => [
      b.bannerType,
      b.tipo === "arma" ? "Weapon" : "Character",
    ]),
  );

  return (
    <div className="flex flex-col gap-8">
      {cabecalho}

      {!historicoCompleto && (
        <p className="text-xs text-texto-suave">{t("avisoParcial")}</p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl font-bold">{t("visaoGeral")}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <CartaoDeNumero
            rotulo={t("totalRotulo")}
            valor={numero.format(total)}
            ajuda={t("totalAjuda")}
          />
          <CartaoDeNumero
            rotulo={t("quatroRotulo")}
            valor={t("quantidadeEPorcento", {
              n: numero.format(quatro),
              p: porcento(quatro, total),
            })}
            ajuda={t("ajudaQuatro")}
          />
          <CartaoDeNumero
            rotulo={t("cincoRotulo")}
            valor={t("quantidadeEPorcento", {
              n: numero.format(cinco),
              p: porcento(cinco, total),
            })}
            ajuda={t("ajudaCinco")}
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {e.porBanner.map((banner) => {
          const temPity = banner.tipo !== "iniciante";
          const disputa =
            banner.tipo === "personagem" || banner.tipo === "arma";
          const chance =
            banner.chanceDoDestaqueAgora === null
              ? null
              : Math.round(banner.chanceDoDestaqueAgora * 100);

          return (
            <section key={banner.bannerType} className={classeDoCartao}>
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-xl font-bold">
                  {nomeDoBanner(banner.tipo)}
                </h2>
                <p className="text-xs text-texto-suave">
                  {t("desejosNoBanner", { n: numero.format(banner.total) })}
                </p>
              </div>

              {temPity && (
                <>
                  {banner.pityMaximoCinco !== null ? (
                    <BarraDePity
                      rotulo={t("pityCinco", {
                        atual: banner.pityAtualCinco,
                        max: banner.pityMaximoCinco,
                      })}
                      atual={banner.pityAtualCinco}
                      maximo={banner.pityMaximoCinco}
                      ajuda={t("ajudaPityCinco", {
                        max: banner.pityMaximoCinco,
                      })}
                    />
                  ) : (
                    <p className="text-sm font-semibold">
                      {t("pityCincoSemMaximo", {
                        atual: banner.pityAtualCinco,
                      })}
                    </p>
                  )}
                  <BarraDePity
                    rotulo={t("pityQuatro", {
                      atual: banner.pityAtualQuatro,
                      max: PITY_DO_QUATRO,
                    })}
                    atual={banner.pityAtualQuatro}
                    maximo={PITY_DO_QUATRO}
                    ajuda={t("ajudaPityQuatro", { max: PITY_DO_QUATRO })}
                  />
                </>
              )}

              {disputa && (
                <div className="flex flex-col gap-1">
                  {banner.garantidoAgora === true && (
                    <p className="text-sm font-semibold">{t("garantidoSim")}</p>
                  )}
                  {banner.garantidoAgora === false && chance !== null && (
                    <p className="text-sm font-semibold">
                      {t("garantidoNao", { chance })}
                    </p>
                  )}
                  {banner.garantidoAgora === null && (
                    <p className="text-sm font-semibold">
                      {t("garantidoDesconhecido")}
                    </p>
                  )}
                  {banner.tipo === "personagem" &&
                    banner.garantidoAgora === false && (
                      <p className="text-xs text-texto-suave">
                        {t("ajudaRadiance")}
                      </p>
                    )}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold">
                  {banner.mediaPorCinco === null
                    ? t("semMediaCinco")
                    : t("mediaCinco", {
                        n: decimal.format(banner.mediaPorCinco),
                      })}
                </p>
                <p className="text-sm font-semibold">
                  {banner.mediaPorQuatro === null
                    ? t("semMediaQuatro")
                    : t("mediaQuatro", {
                        n: decimal.format(banner.mediaPorQuatro),
                      })}
                </p>
                <p className="text-xs text-texto-suave">{t("ajudaMedia")}</p>
              </div>

              {disputa && (
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-semibold">
                    {t("balanco", {
                      ganhos: banner.ganhos5050,
                      perdidos: banner.perdidos5050,
                    })}
                  </p>
                  <p className="text-xs text-texto-suave">
                    {t("ajudaBalanco")}
                  </p>
                  <p className="text-xs text-texto-suave">
                    {t("detalheBalanco", {
                      garantidos: banner.garantidos,
                      indeterminados: banner.indeterminados,
                    })}
                  </p>
                </div>
              )}

              {banner.cincoEstrelas.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className={classeDoRotulo}>{t("cincoDoBanner")}</p>
                  <ListaComModal
                    titulo={`${nomeDoBanner(banner.tipo)} · ${t("cincoDoBanner")}`}
                    itens={[...banner.cincoEstrelas].reverse().map((c) => {
                      const resultado = textoDoResultado(c.resultado);
                      const nomeDoItem = c.nome ?? c.itemId;
                      return (
                        <li
                          key={`${c.itemId}-${c.pulledAt.toISOString()}`}
                          className="flex items-center gap-3 rounded-lg bg-cartao-2 px-3 py-2"
                        >
                          {iconeDe(
                            nomeDoItem,
                            5,
                            tipoDoItemPorBanner.get(banner.bannerType) ??
                              "Character",
                          )}
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="text-sm font-semibold">
                              {nomeDoItem}
                            </span>
                            <span className="text-xs text-texto-suave">
                              {[
                                formatarData(c.pulledAt),
                                t("noDesejo", { n: c.pity }),
                                resultado,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  />
                </div>
              )}
            </section>
          );
        })}
      </div>

      <section className={classeDoCartao}>
        <h2 className="font-display text-xl font-bold">{t("ultimosCinco")}</h2>
        {e.ultimosCinco.length === 0 ? (
          <p className="text-sm text-texto-suave">{t("semMediaCinco")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {e.ultimosCinco.slice(0, 5).map((c) => {
              const nomeDoItem = c.nome ?? c.itemId;
              return (
                <li
                  key={`${c.bannerType}-${c.itemId}-${c.pulledAt.toISOString()}`}
                  className="flex items-center gap-3 rounded-lg bg-cartao-2 px-3 py-2"
                >
                  {iconeDe(
                    nomeDoItem,
                    5,
                    tipoDoItemPorBanner.get(c.bannerType) ?? "Character",
                  )}
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-semibold">{nomeDoItem}</span>
                    <span className="text-xs text-texto-suave">
                      {[
                        formatarData(c.pulledAt),
                        nomeDoBannerPorTipo.get(c.bannerType) ?? null,
                        t("noDesejo", { n: c.pity }),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className={classeDoCartao}>
        <h2 className="font-display text-xl font-bold">{t("colecao")}</h2>
        <p className="text-xs text-texto-suave">{t("ajudaColecao")}</p>

        {maisConstelacoes && (
          <p className="text-sm font-semibold">
            {t("maisConstelacoes", {
              nome: maisConstelacoes.nome ?? maisConstelacoes.itemId,
              n: Math.min(maisConstelacoes.extras, 6),
            })}
          </p>
        )}
        {maisRefinamentos && (
          <p className="text-sm font-semibold">
            {t("maisRefinamentos", {
              nome: maisRefinamentos.nome ?? maisRefinamentos.itemId,
              n: Math.min(maisRefinamentos.copias, 5),
            })}
          </p>
        )}
        <p className="text-sm">
          {t("totalPersonagens", { n: personagens.length })}
        </p>
        <p className="text-sm">{t("totalArmas", { n: armas.length })}</p>

        {repetidos.length === 0 ? (
          <p className="text-sm text-texto-suave">{t("semRepetidos")}</p>
        ) : (
          <ListaComModal
            titulo={t("colecao")}
            itens={repetidos.map((item) => {
              const rotulo =
                item.tipoDoItem === "Character"
                  ? `C${Math.min(item.extras, 6)}`
                  : `R${Math.min(item.copias, 5)}`;
              const nomeDoItem = item.nome ?? item.itemId;
              return (
                <li
                  key={item.itemId}
                  className="flex items-center gap-3 rounded-lg bg-cartao-2 px-3 py-2"
                >
                  {iconeDe(nomeDoItem, item.rarity, item.tipoDoItem)}
                  <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                    <span className="text-sm font-semibold">
                      {nomeDoItem}{" "}
                      <span className="text-texto-suave">({rotulo})</span>
                    </span>
                    <span className="shrink-0 text-xs text-texto-suave">
                      {t("copias", { n: item.copias })} · {item.rarity}★
                    </span>
                  </div>
                </li>
              );
            })}
          />
        )}
      </section>
    </div>
  );
}
