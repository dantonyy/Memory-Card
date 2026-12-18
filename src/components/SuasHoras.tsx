import { getTranslations } from "next-intl/server";
import { buscarHorasPorGenero } from "@/lib/biblioteca";
import { obterSessao } from "@/lib/sessao";

// "Suas horas" (canvas Aurora): título fora do cartão; dentro, o total em destaque, o aviso
// de jogos sem horas e uma barra com a porcentagem de cada gênero mais jogado.
export async function SuasHoras() {
  const t = await getTranslations("Inicio");
  const sessao = await obterSessao();
  const horas = sessao ? await buscarHorasPorGenero(sessao.user.id) : null;

  return (
    <section aria-labelledby="horas-titulo" className="flex min-w-0 flex-col gap-3.5">
      <h2 id="horas-titulo" className="font-display text-[22px]">
        {t("suasHoras")}
      </h2>

      <div className="vidro rounded-[20px] border border-luz p-[18px]">
        {horas && horas.generos.length > 0 ? (
          <Conteudo horas={horas} />
        ) : (
          <p className="text-sm text-texto-suave">
            {sessao ? t("horasVazio") : t("horasEntrar")}
          </p>
        )}
      </div>
    </section>
  );

  function Conteudo({
    horas,
  }: {
    horas: NonNullable<Awaited<ReturnType<typeof buscarHorasPorGenero>>>;
  }) {
    // Um jogo com 2 gêneros conta nos dois: a % é a fatia de cada gênero entre os mais jogados
    const soma = horas.generos.reduce((s, g) => s + g.minutos, 0);

    return (
      <>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-[40px] leading-none">
            {t("totalHoras", { horas: horas.totalHoras })}
          </span>
          <span className="text-[13px] text-texto-suave">{t("noTotal")}</span>
        </div>
        {horas.semHoras > 0 && (
          <p className="mt-1 text-xs text-texto-suave">
            {t("jogosSemHoras", { count: horas.semHoras })}
          </p>
        )}

        <ul className="mt-3.5 flex flex-col gap-2.5">
          {horas.generos.map((genero) => {
            const pct = Math.round((genero.minutos / soma) * 100);
            return (
              <li key={genero.nome} className="flex items-center gap-2.5 text-xs">
                <span className="w-[92px] shrink-0 truncate text-texto-suave">{genero.nome}</span>
                <span
                  aria-hidden="true"
                  className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"
                >
                  <span
                    className="block h-full rounded-full bg-linear-to-r from-primaria to-primaria-clara"
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="w-9 shrink-0 text-right font-semibold">{pct}%</span>
              </li>
            );
          })}
        </ul>
      </>
    );
  }
}
