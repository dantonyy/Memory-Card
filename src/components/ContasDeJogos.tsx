import { getTranslations } from "next-intl/server";
import { buscarCapasDosJogosGacha } from "@/lib/gacha-capas";
import { buscarJogosGachaDaBiblioteca } from "@/lib/gacha-jogos";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { buscarContasGacha } from "@/lib/gacha-perfil";
import { obterSessao } from "@/lib/sessao";
import { BotoesDaContaGacha } from "./BotoesDaContaGacha";
import { FormularioContaGacha } from "./FormularioContaGacha";
import { IconeDoJogo } from "./IconeDoJogo";
import { ImportadorDeHistorico } from "./ImportadorDeHistorico";

const classeDoRotulo =
  "text-xs font-bold tracking-wide text-texto-suave uppercase";

export async function ContasDeJogos() {
  const [t, sessao] = await Promise.all([
    getTranslations("Gacha"),
    obterSessao(),
  ]);

  // Sem login, a página de Conexões já mostra o convite para entrar.
  if (!sessao) return null;

  const [contas, jogosDisponiveis, capas] = await Promise.all([
    buscarContasGacha(sessao.user.id),
    // Só dá para vincular os jogos de gacha que a pessoa tem na biblioteca
    buscarJogosGachaDaBiblioteca(sessao.user.id),
    // Capa de cada jogo (do catálogo); sem capa, o ícone mostra a sigla do jogo
    buscarCapasDosJogosGacha(),
  ]);

  return (
    <section aria-labelledby="gacha-titulo" className="flex flex-col gap-4">
      <h2 id="gacha-titulo" className="font-display text-xl font-semibold">
        {t("titulo")}
      </h2>

      {contas.length > 0 ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {contas.map((conta) => (
            <li
              key={conta.id}
              className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 shadow-suave"
            >
              <div className="flex items-center gap-4">
                <IconeDoJogo
                  jogo={conta.game}
                  capaId={capas[conta.game]}
                  tamanho="grande"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className={classeDoRotulo}>{NOME_DO_JOGO[conta.game]}</p>
                  <p className="font-display text-2xl leading-tight font-bold break-words">
                    {conta.nickname ?? conta.uid}
                  </p>
                  <p className="text-sm text-texto-suave">
                    {t("uid", { uid: conta.uid })}
                  </p>
                </div>
              </div>

              <BotoesDaContaGacha
                id={conta.id}
                atualizavel={conta.source === "ENKA"}
              />

              {(conta.game === "GENSHIN" ||
                conta.game === "HSR" ||
                conta.game === "WUWA") && (
                <ImportadorDeHistorico accountId={conta.id} jogo={conta.game} />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-texto-suave">{t("vazio")}</p>
      )}

      {jogosDisponiveis.length > 0 ? (
        <div className="w-full max-w-xl">
          <FormularioContaGacha jogos={jogosDisponiveis} />
        </div>
      ) : (
        <p className="text-sm text-texto-suave">{t("semJogosNaBiblioteca")}</p>
      )}
    </section>
  );
}
