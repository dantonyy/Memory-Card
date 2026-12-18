import { getFormatter, getTranslations } from "next-intl/server";
import { buscarConquistas, type GrupoDeConquista } from "@/lib/conquistas";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { ComAjuda } from "./ComAjuda";
import { Emblema } from "./Emblema";
import { InterruptorDeBadge } from "./InterruptorDeBadge";

const GRUPOS: GrupoDeConquista[] = ["steam", "gacha", "site"];

// Cor do cartão pelo "tamanho" da conquista: bloqueada (cinza), nível I (violeta),
// nível II (rosa) e nível III ou completa (âmbar). Classes escritas por inteiro
// para o Tailwind enxergar.
export const COR_DO_CARTAO = [
  "from-[rgba(180,180,200,.25)] to-[rgba(26,26,36,.85)]",
  "from-[rgba(139,92,246,.5)] to-[rgba(24,16,60,.85)]",
  "from-[rgba(255,77,154,.45)] to-[rgba(50,12,38,.85)]",
  "from-[rgba(255,176,32,.5)] to-[rgba(40,22,8,.85)]",
] as const;

export async function ConquistasDoPerfil({
  pessoaId,
  veBiblioteca,
  souEu,
}: {
  pessoaId: string;
  veBiblioteca: boolean;
  // Só o dono vê os interruptores
  souEu: boolean;
}) {
  const [t, format, conquistas, pessoa] = await Promise.all([
    getTranslations("Conquistas"),
    getFormatter(),
    buscarConquistas(pessoaId, veBiblioteca, souEu),
    prisma.user.findUnique({
      where: { id: pessoaId },
      select: { hiddenBadges: true },
    }),
  ]);

  // O perfil mostra só o que a pessoa já tem; a lista completa fica em /conquistas
  const alcancadas = conquistas.filter((c) => c.nivel > 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {alcancadas.length === 0 && (
          <p className="text-sm text-texto-suave">{t("vazio")}</p>
        )}
        <Link
          href="/conquistas"
          className="ml-auto text-sm font-semibold text-primaria-clara"
        >
          {t("verTodas")}
        </Link>
      </div>

      {GRUPOS.map((grupo) => {
        const itens = alcancadas.filter((c) => c.grupo === grupo);
        if (itens.length === 0) return null;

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

            {/* A margem de cima dá espaço para o emblema "saltar" para fora do cartão */}
            <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-12 sm:gap-x-3.5 md:grid-cols-3">
              {itens.map((c) => {
                const completa = c.nivel === c.niveis.length;
                const parte = Math.min(100, (c.valor / c.meta) * 100);
                const multiplo = c.niveis.length > 1;
                // 0 = bloqueada; badge única alcançada vale como a mais alta
                const faixa = multiplo ? c.nivel : c.nivel > 0 ? 3 : 0;
                return (
                  <li
                    key={c.chave}
                    className={`relative flex flex-col items-center gap-1 rounded-[20px] border border-white/[.14] bg-linear-to-b px-2.5 pt-[50px] pb-3.5 text-center ${COR_DO_CARTAO[faixa]}`}
                  >
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 drop-shadow-[0_6px_14px_rgba(0,0,0,.45)]">
                      <Emblema
                        chave={c.chave}
                        nivel={c.nivel}
                        niveis={c.niveis.length}
                        grande
                      />
                    </div>

                    <ComAjuda
                      centralizado
                      ajuda={<p>{t(`itens.${c.chave}.regra`)}</p>}
                      rotuloDoBotao={t("comoConseguir")}
                    >
                      <h3 className="font-display text-[15px]">
                        {t(`itens.${c.chave}.nome`)}
                      </h3>
                    </ComAjuda>

                    {multiplo && c.nivel > 0 && (
                      <span className="text-[11px] text-[#D8D3F2]">
                        {t(`nivel.${c.nivel}`)}
                      </span>
                    )}

                    {!completa && (
                      <div
                        aria-hidden="true"
                        className="mt-1.5 h-1 w-3/4 overflow-hidden rounded-full bg-white/[.18]"
                      >
                        <div
                          className="h-full rounded-full bg-linear-to-r from-primaria-clara to-white"
                          style={{ width: `${parte}%` }}
                        />
                      </div>
                    )}
                    <span className="mt-1.5 rounded-full bg-fundo/55 px-2.5 py-0.5 text-[11px] font-bold">
                      {completa
                        ? t("completa", { valor: format.number(c.valor) })
                        : t("progresso", {
                            valor: format.number(c.valor),
                            meta: format.number(c.meta),
                          })}
                    </span>

                    {souEu && (
                      <InterruptorDeBadge
                        chave={c.chave}
                        nome={t(`itens.${c.chave}.nome`)}
                        visivel={!pessoa?.hiddenBadges.includes(c.chave)}
                      />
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
