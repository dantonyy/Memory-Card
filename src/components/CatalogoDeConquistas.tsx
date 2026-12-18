import { getFormatter, getTranslations } from "next-intl/server";
import {
  buscarConquistas,
  CATALOGO_DE_CONQUISTAS,
  CHAVES_DAS_CONQUISTAS,
  type GrupoDeConquista,
} from "@/lib/conquistas";
import { obterSessao } from "@/lib/sessao";
import { COR_DO_CARTAO } from "./ConquistasDoPerfil";
import { Emblema } from "./Emblema";

const GRUPOS: GrupoDeConquista[] = ["steam", "gacha", "site"];
const ALGARISMOS = ["", "I", "II", "III"];

// Lista de TODAS as conquistas e como conseguir cada uma. Quem entrou vê também o
// próprio progresso; quem não entrou vê o catálogo em cores.
export async function CatalogoDeConquistas() {
  const [t, format, sessao] = await Promise.all([
    getTranslations("Conquistas"),
    getFormatter(),
    obterSessao(),
  ]);

  const progresso = sessao
    ? new Map(
        (await buscarConquistas(sessao.user.id, true, true)).map((c) => [
          c.chave,
          c,
        ]),
      )
    : null;

  return (
    <div className="flex flex-col gap-8">
      {!sessao && (
        <p className="text-sm text-texto-suave">{t("pagina.dicaVisitante")}</p>
      )}

      {GRUPOS.map((grupo) => {
        const chaves = CHAVES_DAS_CONQUISTAS.filter(
          (chave) => CATALOGO_DE_CONQUISTAS[chave].grupo === grupo,
        );

        return (
          <section key={grupo} className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-display text-xl">
                {t(`grupos.${grupo}.titulo`)}
              </h2>
              <p className="text-xs text-texto-suave">
                {t(`grupos.${grupo}.regra`)}
              </p>
            </div>

            <ul className="mt-10 grid gap-x-3.5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {chaves.map((chave) => {
                const { niveis } = CATALOGO_DE_CONQUISTAS[chave];
                const meu = progresso?.get(chave);
                const multiplo = niveis.length > 1;
                const nivel = meu ? meu.nivel : niveis.length;
                const completa = meu ? meu.nivel === niveis.length : false;
                const faixa = !meu
                  ? 1
                  : multiplo
                    ? meu.nivel
                    : meu.nivel > 0
                      ? 3
                      : 0;
                const parte = meu
                  ? Math.min(100, (meu.valor / meu.meta) * 100)
                  : 0;

                return (
                  <li
                    key={chave}
                    className={`relative flex flex-col items-center gap-2 rounded-[20px] border border-white/[.14] bg-linear-to-b px-4 pt-[50px] pb-4 text-center ${COR_DO_CARTAO[faixa]}`}
                  >
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 drop-shadow-[0_6px_14px_rgba(0,0,0,.45)]">
                      <Emblema
                        chave={chave}
                        nivel={nivel}
                        niveis={niveis.length}
                        grande
                      />
                    </div>

                    <h3 className="font-display text-[17px]">
                      {t(`itens.${chave}.nome`)}
                    </h3>
                    <p className="text-xs font-semibold text-[#D8D3F2]">
                      {t(`itens.${chave}.regra`)}
                    </p>
                    <p className="text-[13px] leading-relaxed text-texto-suave">
                      {t(`itens.${chave}.detalhe`)}
                    </p>

                    <div className="mt-1 flex flex-col items-center gap-1.5">
                      <span className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase">
                        {multiplo ? t("pagina.niveis") : t("pagina.unica")}
                      </span>
                      <ul className="flex flex-wrap justify-center gap-1.5">
                        {niveis.map((minimo, indice) => {
                          const alcancado = meu ? meu.nivel > indice : false;
                          return (
                            <li
                              key={minimo}
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                alcancado
                                  ? "bg-white/25 text-texto"
                                  : "bg-fundo/55 text-texto-suave"
                              }`}
                            >
                              {multiplo ? `${ALGARISMOS[indice + 1]} · ` : ""}
                              {format.number(minimo)}
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    {meu && (
                      <>
                        {!completa && (
                          <div
                            aria-hidden="true"
                            className="mt-1 h-1 w-3/4 overflow-hidden rounded-full bg-white/[.18]"
                          >
                            <div
                              className="h-full rounded-full bg-linear-to-r from-primaria-clara to-white"
                              style={{ width: `${parte}%` }}
                            />
                          </div>
                        )}
                        <span className="rounded-full bg-fundo/55 px-2.5 py-0.5 text-[11px] font-bold">
                          {completa
                            ? t("pagina.alcancada")
                            : t("progresso", {
                                valor: format.number(meu.valor),
                                meta: format.number(meu.meta),
                              })}
                        </span>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
