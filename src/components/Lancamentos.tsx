import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarNovosJogos } from "@/lib/jogos";
import { LinhaDeJogo } from "./LinhaDeJogo";

export async function Lancamentos() {
  const t = await getTranslations("Inicio");
  const format = await getFormatter();
  const jogos = await buscarNovosJogos(4);

  if (jogos.length === 0) return null;

  return (
    <section aria-labelledby="lancamentos-titulo" className="rounded-cartao bg-cartao p-3.5">
      <div className="flex items-baseline justify-between">
        <h2 id="lancamentos-titulo" className="font-display text-lg font-bold">
          {t("lancamentos")}
        </h2>
        <Link href="/jogos" className="text-sm font-bold text-primaria-clara">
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
