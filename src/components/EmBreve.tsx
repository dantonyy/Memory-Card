import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarEmBreve } from "@/lib/jogos";
import { LinhaDeJogo } from "./LinhaDeJogo";

// Bloco do Início com os próximos lançamentos mais aguardados
export async function EmBreve() {
  const t = await getTranslations("Inicio");
  const format = await getFormatter();

  let jogos: Awaited<ReturnType<typeof buscarEmBreve>> = [];
  try {
    jogos = await buscarEmBreve(4);
  } catch {
    // Se o IGDB falhar, o bloco simplesmente não aparece
    return null;
  }

  if (jogos.length === 0) return null;

  return (
    <section
      aria-labelledby="em-breve-titulo"
      className="vidro rounded-[20px] border border-luz p-3.5"
    >
      <div className="flex items-baseline justify-between">
        <h2 id="em-breve-titulo" className="font-display text-lg font-bold">
          {t("emBreve")}
        </h2>
        <Link
          href="/jogos?ordem=embreve"
          className="text-sm font-bold text-primaria-clara"
        >
          {t("verMais")}
        </Link>
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {jogos.map((jogo) => (
          <li key={jogo.id}>
            <LinhaDeJogo
              jogo={jogo}
              // UTC para o dia não voltar um para trás no horário do Brasil
              detalhe={
                jogo.releasedAt
                  ? format.dateTime(jogo.releasedAt, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "UTC",
                    })
                  : null
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
