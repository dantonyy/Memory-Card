import { getFormatter, getTranslations } from "next-intl/server";
import { buscarConquistas, type GrupoDeConquista } from "@/lib/conquistas";
import { prisma } from "@/lib/prisma";
import { Emblema } from "./Emblema";
import { InterruptorDeBadge } from "./InterruptorDeBadge";

const GRUPOS: GrupoDeConquista[] = ["steam", "gacha", "site"];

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

  return (
    <div className="flex flex-col gap-8">
      {GRUPOS.map((grupo) => {
        const itens = conquistas.filter((c) => c.grupo === grupo);
        if (itens.length === 0) return null;

        return (
          <section key={grupo} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-2xl font-bold">
                {t(`grupos.${grupo}.titulo`)}
              </h2>
              <p className="text-sm text-texto-suave">
                {t(`grupos.${grupo}.regra`)}
              </p>
            </div>

            <ul className="grid gap-3 md:grid-cols-2">
              {itens.map((c) => {
                const completa = c.nivel === c.niveis.length;
                const parte = Math.min(100, (c.valor / c.meta) * 100);
                return (
                  <li
                    key={c.chave}
                    className="flex gap-4 rounded-cartao bg-cartao p-4"
                  >
                    <Emblema
                      chave={c.chave}
                      nivel={c.nivel}
                      niveis={c.niveis.length}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <h3 className="font-display font-bold">
                          {t(`itens.${c.chave}.nome`)}
                        </h3>
                        {c.niveis.length > 1 && c.nivel > 0 && (
                          <span className="text-xs font-bold text-nota uppercase">
                            {t(`nivel.${c.nivel}`)}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-texto-suave">
                        {t(`itens.${c.chave}.regra`)}
                      </p>
                      <div
                        aria-hidden="true"
                        className="h-2 overflow-hidden rounded-full bg-cartao-2"
                      >
                        <div
                          className="h-full rounded-full bg-primaria"
                          style={{ width: `${parte}%` }}
                        />
                      </div>
                      <p className="text-xs text-texto-suave">
                        {completa
                          ? t("completa", { valor: format.number(c.valor) })
                          : t("progresso", {
                              valor: format.number(c.valor),
                              meta: format.number(c.meta),
                            })}
                      </p>
                      {souEu && (
                        <InterruptorDeBadge
                          chave={c.chave}
                          nome={t(`itens.${c.chave}.nome`)}
                          visivel={!pessoa?.hiddenBadges.includes(c.chave)}
                        />
                      )}
                    </div>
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
