import { getTranslations } from "next-intl/server";
import { buscarHorasPorGenero } from "@/lib/biblioteca";
import { obterSessao } from "@/lib/sessao";

// Uma cor por fatia (variáveis do tema) e a classe do quadradinho da legenda
const CORES = [
  { css: "var(--primaria)", classe: "bg-primaria" },
  { css: "var(--destaque)", classe: "bg-destaque" },
  { css: "var(--amarelo)", classe: "bg-amarelo" },
];

export async function SuasHoras() {
  const t = await getTranslations("Inicio");
  const sessao = await obterSessao();
  const horas = sessao ? await buscarHorasPorGenero(sessao.user.id) : null;

  return (
    <section
      aria-labelledby="horas-titulo"
      className="rounded-cartao bg-cartao p-4 shadow-suave"
    >
      <h2 id="horas-titulo" className="font-display text-lg font-bold">
        {t("suasHoras")}
      </h2>

      {horas && horas.generos.length > 0 ? (
        <Rosca horas={horas} />
      ) : (
        <p className="mt-3 text-sm text-texto-suave">
          {sessao ? t("horasVazio") : t("horasEntrar")}
        </p>
      )}
    </section>
  );

  async function Rosca({
    horas,
  }: {
    horas: NonNullable<Awaited<ReturnType<typeof buscarHorasPorGenero>>>;
  }) {
    // Cada gênero ocupa uma fatia proporcional aos minutos jogados
    const somaMinutos = horas.generos.reduce((soma, g) => soma + g.minutos, 0);
    const fatias = horas.generos.reduce<{ css: string[]; ate: number }>(
      (acc, genero, indice) => {
        const fim = acc.ate + (genero.minutos / somaMinutos) * 100;
        return {
          css: [...acc.css, `${CORES[indice].css} ${acc.ate}% ${fim}%`],
          ate: fim,
        };
      },
      { css: [], ate: 0 },
    );

    return (
      <div className="mt-3 flex items-center gap-4">
        <div
          aria-hidden="true"
          className="relative size-28 shrink-0 rounded-full"
          style={{ background: `conic-gradient(${fatias.css.join(", ")})` }}
        >
          <div className="absolute inset-3.5 flex flex-col items-center justify-center rounded-full bg-cartao">
            <span className="font-display text-xl leading-none">
              {t("totalHoras", { horas: horas.totalHoras })}
            </span>
            <span className="text-[11px] font-semibold text-texto-suave">
              {t("noTotal")}
            </span>
          </div>
        </div>

        <ul className="flex min-w-0 flex-1 flex-col gap-3 text-sm font-semibold">
          {horas.generos.map((genero, indice) => (
            <li key={genero.nome} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`size-2.5 shrink-0 rounded-full ${CORES[indice].classe}`}
              />
              <span className="truncate">{genero.nome}</span>
              <span className="ml-auto shrink-0 font-display text-base">
                {t("totalHoras", { horas: genero.horas })}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
}
