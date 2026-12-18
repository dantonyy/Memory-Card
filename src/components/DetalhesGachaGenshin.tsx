import { getLocale, getTranslations } from "next-intl/server";
import { ComAjuda } from "@/components/ComAjuda";
import { IconeDoItem } from "@/components/IconeDoItem";
import { ListaComModal } from "@/components/ListaComModal";
import {
  buscarDestaquesDosBanners,
  buscarItensPadrao,
} from "@/lib/gacha-catalogo";
import {
  REGRAS_POR_JOGO,
  chaveDoNome,
  TIPO_DO_ITEM_DA_ARMA,
  type JogoComHistorico,
} from "@/lib/gacha-regras";
import {
  calcularEstatisticas,
  type ResultadoDoCinco,
  type ResumoDoBanner,
} from "@/lib/gacha-estatisticas";
import {
  BANNERS_DE_ARMA_WUWA,
  chaveDoBannerWuwa,
} from "@/lib/gacha-banners-wuwa";
import { buscarIconesDoCatalogo } from "@/lib/gacha-icones";
import { prisma } from "@/lib/prisma";

// A cada quantos desejos sem 4★ (ou 5★) o próximo 4★ é garantido
const PITY_DO_QUATRO = 10;

const classeDoCartao =
  "vidro flex flex-col gap-3 rounded-[20px] border border-luz p-4 md:p-[18px]";
const classeDoRotulo =
  "text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase";

function CartaoDeNumero({
  rotulo,
  valor,
  ajuda,
  explicar,
}: {
  rotulo: string;
  valor: string;
  ajuda: string;
  explicar: string;
}) {
  return (
    <div className="flex flex-col gap-1 vidro rounded-[20px] border border-luz p-4">
      <ComAjuda ajuda={<p>{ajuda}</p>} rotuloDoBotao={explicar}>
        <p className={classeDoRotulo}>{rotulo}</p>
      </ComAjuda>
      <p className="font-display text-2xl leading-tight">{valor}</p>
    </div>
  );
}

function BarraDePity({
  rotulo,
  atual,
  maximo,
  ajuda,
  explicar,
}: {
  rotulo: string;
  atual: number;
  maximo: number;
  ajuda: string;
  explicar: string;
}) {
  const largura = maximo > 0 ? Math.min(100, (atual / maximo) * 100) : 0;
  return (
    <div className="flex flex-col gap-1">
      <ComAjuda ajuda={<p>{ajuda}</p>} rotuloDoBotao={explicar}>
        <p className="text-sm font-semibold">{rotulo}</p>
      </ComAjuda>
      <div
        role="progressbar"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={maximo}
        aria-valuenow={Math.min(atual, maximo)}
        className="h-2 overflow-hidden rounded-full bg-white/[.18]"
      >
        <div
          className="h-full rounded-full bg-linear-to-r from-primaria-clara to-white"
          style={{ width: `${largura}%` }}
        />
      </div>
    </div>
  );
}

// Corpo do histórico detalhado (visão geral, banners, últimos 5★ e coleção) do
// Genshin ou do HSR. Quem chama já conferiu que a pessoa pode ver este histórico.
export async function DetalhesGachaGenshin({
  contaId,
  jogo = "GENSHIN",
}: {
  contaId: number;
  jogo?: JogoComHistorico;
}) {
  const ehHsr = jogo === "HSR";
  const ehZzz = jogo === "ZZZ";
  const ehWuwa = jogo === "WUWA";
  const [t, locale] = await Promise.all([
    getTranslations("GachaEstatisticas"),
    getLocale(),
  ]);

  const [pulls, itensPadrao, icones, destaques] = await Promise.all([
    prisma.gachaPull.findMany({
      where: { accountId: contaId },
      select: {
        recordId: true,
        bannerType: true,
        bannerId: true,
        itemId: true,
        name: true,
        itemType: true,
        rarity: true,
        pulledAt: true,
      },
    }),
    buscarItensPadrao(jogo),
    buscarIconesDoCatalogo(jogo),
    buscarDestaquesDosBanners(jogo),
  ]);
  if (pulls.length === 0) return null;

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
          dados?.itemType ??
          (tipoPadrao === "Weapon" || tipoPadrao === "Light Cone"
            ? "Weapon"
            : "Character")
        }
      />
    );
  }

  function nomeDoBanner({ tipo, bannerType }: ResumoDoBanner): string {
    if (ehWuwa) {
      const chave = chaveDoBannerWuwa(bannerType);
      return chave ? t(chave) : t("bannerPadrao");
    }
    const nome = nomeDoTipo(tipo);
    return REGRAS_POR_JOGO[jogo][bannerType]?.colaboracao
      ? `${nome} · ${t("colaboracao")}`
      : nome;
  }

  function nomeDoTipo(tipo: ResumoDoBanner["tipo"]): string {
    switch (tipo) {
      case "personagem":
        return ehZzz ? t("canalExclusivo") : t("bannerPersonagem");
      case "arma":
        return ehHsr
          ? t("bannerConeDeLuz")
          : ehZzz
            ? t("canalWEngine")
            : t("bannerArma");
      case "padrao":
        return ehZzz ? t("canalPadraoZzz") : t("bannerPadrao");
      case "bangboo":
        return t("canalBangboo");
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

  const e = calcularEstatisticas(jogo, pulls, itensPadrao, destaques);
  const total = e.total;
  // Só 4★ e 5★ entram nas estatísticas: os 3★ são comuns demais
  const soma = (campo: "quatro" | "cinco") =>
    e.porBanner.reduce((acumulado, banner) => acumulado + banner[campo], 0);
  const quatro = soma("quatro");
  const cinco = soma("cinco");

  // A API do jogo só devolve ~6 meses e nunca traz o banner de iniciante (100).
  // Se há desejos desse banner, o histórico veio completo (ex.: importação do
  // paimon.moe) e o primeiro trecho de pity é confiável.
  const historicoCompleto = ehHsr || pulls.some((p) => p.bannerType === "100");

  // A coleção também só considera 4★ e 5★ (senão as armas 3★ repetidas dominam)
  const colecao = e.colecao.filter((i) => i.rarity >= 4);
  const personagens = colecao.filter((i) => i.tipoDoItem === "Character");
  const armas = colecao.filter((i) => i.tipoDoItem === TIPO_DO_ITEM_DA_ARMA[jogo]);
  const maisConstelacoes = personagens[0]?.extras ? personagens[0] : null;
  const maisRefinamentos = armas[0]?.extras ? armas[0] : null;
  // Todos os itens repetidos: a lista mostra 5 e o modal mostra o resto
  const repetidos = colecao.filter((i) => i.extras > 0);

  const tituloDaColecao = ehZzz
    ? t("colecaoZzz")
    : ehHsr
      ? t("colecaoHsr")
      : ehWuwa
        ? t("colecaoWuwa")
        : t("colecao");

  const nomeDoBannerPorTipo = new Map(
    e.porBanner.map((b) => [b.bannerType, nomeDoBanner(b)]),
  );
  // No banner de armas o item é arma; nos demais, o catálogo decide
  const tipoDoItemPorBanner = new Map(
    e.porBanner.map((b) => [
      b.bannerType,
      b.tipo === "arma" || (ehWuwa && BANNERS_DE_ARMA_WUWA.has(b.bannerType))
        ? "Weapon"
        : "Character",
    ]),
  );

  return (
    <div className="flex flex-col gap-8">
      {!historicoCompleto && (
        <p className="text-xs text-texto-suave">
          {t(ehWuwa ? "avisoParcialWuwa" : "avisoParcial")}
        </p>
      )}
      {ehZzz && (
        <p className="text-xs text-texto-suave">{t("avisoRanksZzz")}</p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl">{t("visaoGeral")}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <CartaoDeNumero
            rotulo={t("totalRotulo")}
            valor={numero.format(total)}
            ajuda={t("totalAjuda")}
            explicar={t("explicar")}
          />
          <CartaoDeNumero
            rotulo={t("quatroRotulo")}
            valor={t("quantidadeEPorcento", {
              n: numero.format(quatro),
              p: porcento(quatro, total),
            })}
            ajuda={
              ehZzz
                ? t("ajudaQuatroZzz")
                : ehWuwa
                  ? t("ajudaQuatroWuwa")
                  : t("ajudaQuatro")
            }
            explicar={t("explicar")}
          />
          <CartaoDeNumero
            rotulo={t("cincoRotulo")}
            valor={t("quantidadeEPorcento", {
              n: numero.format(cinco),
              p: porcento(cinco, total),
            })}
            ajuda={
              ehHsr
                ? t("ajudaCincoHsr")
                : ehZzz
                  ? t("ajudaCincoZzz")
                  : ehWuwa
                    ? t("ajudaCincoWuwa")
                    : t("ajudaCinco")
            }
            explicar={t("explicar")}
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {e.porBanner.map((banner) => {
          const temPity = banner.tipo !== "iniciante";
          // Só tem 50/50 quando as regras do banner definem uma chance de destaque
          // (no banner de arma do Wuthering Waves o destaque é sempre garantido)
          const disputa =
            (banner.tipo === "personagem" || banner.tipo === "arma") &&
            REGRAS_POR_JOGO[jogo][banner.bannerType]?.chanceDoDestaque != null;
          const chance =
            banner.chanceDoDestaqueAgora === null
              ? null
              : Math.round(banner.chanceDoDestaqueAgora * 100);

          return (
            <section key={banner.bannerType} className={classeDoCartao}>
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-xl">
                  {nomeDoBanner(banner)}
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
                      explicar={t("explicar")}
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
                    explicar={t("explicar")}
                  />
                </>
              )}

              {disputa && (
                <div className="flex flex-col gap-1">
                  {banner.garantidoAgora === true && (
                    <p className="text-sm font-semibold">{t("garantidoSim")}</p>
                  )}
                  {banner.garantidoAgora === false && chance !== null && (
                    <>
                      {!ehHsr && !ehZzz && !ehWuwa && banner.tipo === "personagem" ? (
                        <ComAjuda
                          ajuda={<p>{t("ajudaRadiance")}</p>}
                          rotuloDoBotao={t("explicar")}
                        >
                          <p className="text-sm font-semibold">
                            {t("garantidoNao", { chance })}
                          </p>
                        </ComAjuda>
                      ) : (
                        <p className="text-sm font-semibold">
                          {t("garantidoNao", { chance })}
                        </p>
                      )}
                    </>
                  )}
                  {banner.garantidoAgora === null && (
                    <p className="text-sm font-semibold">
                      {t("garantidoDesconhecido")}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-1">
                <ComAjuda
                  ajuda={<p>{t("ajudaMedia")}</p>}
                  rotuloDoBotao={t("explicar")}
                >
                  <p className="text-sm font-semibold">
                    {banner.mediaPorCinco === null
                      ? t("semMediaCinco")
                      : t("mediaCinco", {
                          n: decimal.format(banner.mediaPorCinco),
                        })}
                  </p>
                </ComAjuda>
                <p className="text-sm font-semibold">
                  {banner.mediaPorQuatro === null
                    ? t("semMediaQuatro")
                    : t("mediaQuatro", {
                        n: decimal.format(banner.mediaPorQuatro),
                      })}
                </p>
              </div>

              {disputa && (
                <ComAjuda
                  ajuda={
                    <>
                      <p>{t("ajudaBalanco")}</p>
                      <p>
                        {t("detalheBalanco", {
                          garantidos: banner.garantidos,
                          indeterminados: banner.indeterminados,
                        })}
                      </p>
                    </>
                  }
                  rotuloDoBotao={t("explicar")}
                >
                  <p className="text-sm font-semibold">
                    {t("balanco", {
                      ganhos: banner.ganhos5050,
                      perdidos: banner.perdidos5050,
                    })}
                  </p>
                </ComAjuda>
              )}

              {banner.cincoEstrelas.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className={classeDoRotulo}>{t("cincoDoBanner")}</p>
                  <ListaComModal
                    titulo={`${nomeDoBanner(banner)} · ${t("cincoDoBanner")}`}
                    itens={[...banner.cincoEstrelas].reverse().map((c) => {
                      const resultado = textoDoResultado(c.resultado);
                      const nomeDoItem = c.nome ?? c.itemId;
                      return (
                        <li
                          key={`${c.itemId}-${c.pulledAt.toISOString()}`}
                          className="flex items-center gap-3 rounded-2xl border border-white/[.07] bg-white/[.04] px-3 py-2"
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
        <h2 className="font-display text-xl">{t("ultimosCinco")}</h2>
        {e.ultimosCinco.length === 0 ? (
          <p className="text-sm text-texto-suave">{t("semMediaCinco")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {e.ultimosCinco.slice(0, 5).map((c) => {
              const nomeDoItem = c.nome ?? c.itemId;
              return (
                <li
                  key={`${c.bannerType}-${c.itemId}-${c.pulledAt.toISOString()}`}
                  className="flex items-center gap-3 rounded-2xl border border-white/[.07] bg-white/[.04] px-3 py-2"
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
        <ComAjuda
          ajuda={
            <p>
              {ehZzz
                ? t("ajudaColecaoZzz")
                : ehHsr
                  ? t("ajudaColecaoHsr")
                  : ehWuwa
                    ? t("ajudaColecaoWuwa")
                    : t("ajudaColecao")}
            </p>
          }
          rotuloDoBotao={t("explicar")}
        >
          <h2 className="font-display text-xl">{tituloDaColecao}</h2>
        </ComAjuda>

        {maisConstelacoes && (
          <p className="text-sm font-semibold">
            {t(
              ehZzz
                ? "maisMindscapes"
                : ehHsr
                  ? "maisEidolons"
                  : ehWuwa
                    ? "maisCadeias"
                    : "maisConstelacoes",
              {
                nome: maisConstelacoes.nome ?? maisConstelacoes.itemId,
                n: Math.min(maisConstelacoes.extras, 6),
              },
            )}
          </p>
        )}
        {maisRefinamentos && (
          <p className="text-sm font-semibold">
            {t(
              ehZzz
                ? "maisFases"
                : ehHsr
                  ? "maisSobreposicoes"
                  : ehWuwa
                    ? "maisRanks"
                    : "maisRefinamentos",
              {
                nome: maisRefinamentos.nome ?? maisRefinamentos.itemId,
                n: Math.min(maisRefinamentos.copias, 5),
              },
            )}
          </p>
        )}
        <p className="text-sm">
          {t("totalPersonagens", { n: personagens.length })}
        </p>
        <p className="text-sm">
          {t(
            ehZzz
              ? "totalWEngines"
              : ehHsr
                ? "totalConesDeLuz"
                : "totalArmas",
            { n: armas.length },
          )}
        </p>

        {repetidos.length === 0 ? (
          <p className="text-sm text-texto-suave">{t("semRepetidos")}</p>
        ) : (
          <ListaComModal
            titulo={tituloDaColecao}
            itens={repetidos.map((item) => {
              // Genshin: constelação (C) e refinamento (R). HSR: eidolon (E) e sobreposição (S).
              // ZZZ: Mindscape (M) e fase da W-Engine (P)
              const rotulo =
                item.tipoDoItem === "Character"
                  ? `${ehZzz ? "M" : ehHsr ? "E" : ehWuwa ? "S" : "C"}${Math.min(item.extras, 6)}`
                  : `${ehZzz ? "P" : ehHsr ? "S" : "R"}${Math.min(item.copias, 5)}`;
              const nomeDoItem = item.nome ?? item.itemId;
              return (
                <li
                  key={item.itemId}
                  className="flex items-center gap-3 rounded-2xl border border-white/[.07] bg-white/[.04] px-3 py-2"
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
