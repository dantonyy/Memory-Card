import { getTranslations } from "next-intl/server";
import {
  buscarEmAlta,
  buscarMaisAvaliados,
  buscarMaisJogadosNoSite,
  buscarRankingDoIgdb,
  buscarRankingDoSite,
} from "@/lib/jogos";
import { AbasLaterais } from "./AbasLaterais";
import { ChipNota } from "./ChipNota";
import { LinhaDeJogo } from "./LinhaDeJogo";

export async function TopJogos() {
  const t = await getTranslations("Inicio");
  const [avaliados, emAlta, maisJogados, rankingIgdb, rankingSite] =
    await Promise.all([
      buscarMaisAvaliados(),
      buscarEmAlta(),
      buscarMaisJogadosNoSite(),
      // Se o IGDB falhar, só somem as etiquetas de posição
      buscarRankingDoIgdb().catch(() => [] as number[]),
      buscarRankingDoSite(),
    ]);

  // A legenda diz qual é o critério de cada lista
  const lista = (
    legenda: string,
    itens: { chave: number; linha: React.ReactNode }[],
    vazio?: string,
  ) => (
    <ul className="flex flex-col gap-3">
      <li className="text-xs text-texto-suave">{legenda}</li>
      {itens.length === 0 && vazio && (
        <li className="text-sm text-texto-suave">{vazio}</li>
      )}
      {itens.map((item, indice) => (
        <li key={item.chave} className="flex items-center gap-2.5">
          {/* Posição no ranking; as três primeiras ganham destaque */}
          <span
            aria-hidden="true"
            className={`w-5 shrink-0 text-center font-display text-base font-bold ${
              indice < 3 ? "text-primaria-clara" : "text-texto-suave"
            }`}
          >
            {indice + 1}
          </span>
          <div className="min-w-0 flex-1">{item.linha}</div>
        </li>
      ))}
    </ul>
  );

  return (
    <AbasLaterais
      titulo={t("rankings")}
      abas={[
        {
          rotulo: t("rankAvaliados"),
          conteudo: lista(
            t("criterioAvaliados"),
            avaliados.map((jogo) => ({
              chave: jogo.id,
              linha: (
                <LinhaDeJogo
                  jogo={jogo}
                  detalhe={t("avaliacoes", {
                    count: jogo.totalRatingCount ?? 0,
                  })}
                  direita={
                    jogo.totalRating != null && (
                      <ChipNota nota={jogo.totalRating} />
                    )
                  }
                />
              ),
            })),
          ),
        },
        {
          rotulo: t("emAlta"),
          conteudo: lista(
            t("criterioEmAlta"),
            emAlta.map((jogo) => {
              const posicao =
                rankingSite.findIndex((item) => item.gameId === jogo.id) + 1;
              // Ex.: "#3 aqui · 1.747 avaliações" (sem posição: "Fora do ranking")
              const detalhe = [
                posicao > 0 ? t("posicaoAqui", { posicao }) : t("foraDoRanking"),
                t("avaliacoes", { count: jogo.totalRatingCount ?? 0 }),
              ].join(" · ");
              return {
                chave: jogo.id,
                linha: (
                  <LinhaDeJogo
                    jogo={jogo}
                    detalhe={detalhe}
                    direita={
                      jogo.totalRating != null && (
                        <ChipNota nota={jogo.totalRating} />
                      )
                    }
                  />
                ),
              };
            }),
          ),
        },
        {
          rotulo: t("rankSite"),
          conteudo: lista(
            t("criterioSite"),
            maisJogados.map((jogo) => {
              const posicao = rankingIgdb.indexOf(jogo.igdbId) + 1;
              // Ex.: "12 pessoas jogando · #8 no IGDB"
              const detalhe = [
                t("jogandoAgora", { count: jogo.jogando }),
                posicao > 0 ? t("posicaoNoIgdb", { posicao }) : null,
              ]
                .filter(Boolean)
                .join(" · ");
              return {
                chave: jogo.id,
                linha: (
                  <LinhaDeJogo
                    jogo={jogo}
                    detalhe={detalhe}
                    direita={
                      jogo.totalRating != null && (
                        <ChipNota nota={jogo.totalRating} />
                      )
                    }
                  />
                ),
              };
            }),
            t("siteVazio"),
          ),
        },
      ]}
    />
  );
}
