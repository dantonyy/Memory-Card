import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarJogosGachaDaBiblioteca } from "@/lib/gacha-jogos";
import { buscarContasGacha } from "@/lib/gacha-perfil";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { BotoesDaContaGacha } from "./BotoesDaContaGacha";
import { FormularioContaGacha } from "./FormularioContaGacha";
import { ImportadorDeHistorico } from "./ImportadorDeHistorico";

const classeDoRotulo =
  "text-xs font-bold tracking-wide text-texto-suave uppercase";

export async function CartoesGacha({
  params,
}: {
  params: Promise<{ usuario: string }>;
}) {
  const { usuario } = await params;
  const [t, tHistorico, locale, sessao] = await Promise.all([
    getTranslations("Gacha"),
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
  const [contas, jogosDisponiveis, contasComHistoricoPublico] =
    await Promise.all([
      buscarContasGacha(dono.id),
      // Só o dono vincula contas, e só dos jogos que tem na biblioteca
      souEu ? buscarJogosGachaDaBiblioteca(dono.id) : Promise.resolve([]),
      // Contas de Genshin cujo histórico o dono tornou público
      prisma.gachaAccount.findMany({
        where: { userId: dono.id, game: "GENSHIN", historyPublic: true },
        select: { id: true },
      }),
    ]);
  const idsComHistoricoPublico = new Set(
    contasComHistoricoPublico.map((c) => c.id),
  );

  // Visitante não vê a seção vazia. O dono só vê a seção se tiver algum jogo
  // de gacha na biblioteca ou alguma conta já vinculada.
  if (contas.length === 0 && jogosDisponiveis.length === 0) return null;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display text-2xl font-bold">{t("titulo")}</h2>

      {contas.length > 0 ? (
        <>
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {contas.map((conta) => {
              const detalhes = conta.details;

              const cabecalho = [
                conta.level !== null ? t("nivel", { n: conta.level }) : null,
                conta.region ? t("servidor", { servidor: conta.region }) : null,
                t("uid", { uid: conta.uid }),
              ]
                .filter(Boolean)
                .join(" · ");

              const linhas: string[] = [];
              if (detalhes.worldLevel !== undefined) {
                linhas.push(
                  conta.game === "HSR"
                    ? t("nivelDeEquilibrio", { n: detalhes.worldLevel })
                    : t("nivelDeMundo", { n: detalhes.worldLevel }),
                );
              }
              if (detalhes.achievements !== undefined) {
                linhas.push(t("conquistas", { n: detalhes.achievements }));
              }
              if (detalhes.characters !== undefined) {
                linhas.push(t("personagens", { n: detalhes.characters }));
              }
              if (detalhes.abyss && detalhes.abyss.floor > 0) {
                linhas.push(
                  t("abismo", {
                    andar: detalhes.abyss.floor,
                    camara: detalhes.abyss.chamber,
                    estrelas: detalhes.abyss.stars,
                  }),
                );
              }

              const rodape =
                conta.source === "MANUAL" || !conta.fetchedAt
                  ? t("manual")
                  : t("atualizadoEm", {
                      data: conta.fetchedAt.toLocaleString(locale, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }),
                    });

              // O dono sempre acessa o histórico; visitante só se estiver público
              const mostrarLinkDoHistorico =
                conta.game === "GENSHIN" &&
                (souEu || idsComHistoricoPublico.has(conta.id));

              return (
                <li
                  key={conta.id}
                  className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 shadow-suave"
                >
                  <div className="flex flex-col gap-1">
                    <p className={classeDoRotulo}>{NOME_DO_JOGO[conta.game]}</p>
                    <p className="font-display text-2xl leading-tight font-bold break-words">
                      {conta.nickname ?? conta.uid}
                    </p>
                    <p className="text-sm text-texto-suave">{cabecalho}</p>
                  </div>

                  {linhas.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {linhas.map((linha) => (
                        <li
                          key={linha}
                          className="rounded-full bg-cartao-2 px-3 py-1 text-xs font-semibold"
                        >
                          {linha}
                        </li>
                      ))}
                    </ul>
                  )}

                  <p className="text-xs text-texto-suave">{rodape}</p>

                  {mostrarLinkDoHistorico && (
                    <Link
                      href={`/u/${usuario}/gacha/genshin`}
                      className="w-fit text-sm font-semibold text-primaria"
                    >
                      {`${tHistorico("titulo")} →`}
                    </Link>
                  )}

                  {souEu && (
                    <BotoesDaContaGacha
                      id={conta.id}
                      atualizavel={conta.source === "ENKA"}
                    />
                  )}

                  {souEu && conta.game === "GENSHIN" && (
                    <ImportadorDeHistorico accountId={conta.id} />
                  )}
                </li>
              );
            })}
          </ul>

          <p className="text-xs text-texto-suave">{t("aviso")}</p>
        </>
      ) : (
        <p className="text-sm text-texto-suave">{t("vazio")}</p>
      )}

      {souEu && jogosDisponiveis.length > 0 && (
        <FormularioContaGacha jogos={jogosDisponiveis} />
      )}

      {souEu && jogosDisponiveis.length === 0 && (
        <p className="text-sm text-texto-suave">{t("semJogosNaBiblioteca")}</p>
      )}
    </section>
  );
}
