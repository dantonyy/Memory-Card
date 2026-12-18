import { classeCartao } from "./ui/estilos";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  buscarIndiesLancados,
  buscarMaisAvaliadosLancados,
  buscarMaisEsperadosLancados,
  buscarNovosJogos,
} from "@/lib/jogos";
import { AbasDeLancamentos } from "./AbasDeLancamentos";

type JogoDaLista = {
  id: number;
  title: string;
  slug: string;
  coverImageId: string | null;
  releasedAt: Date | null;
};

// Se uma lista falhar (o IGDB fora do ar, por exemplo), só ela fica vazia
async function ou<T>(promessa: Promise<T[]>): Promise<T[]> {
  try {
    return await promessa;
  } catch {
    return [];
  }
}

export async function Lancamentos() {
  const t = await getTranslations("Inicio");
  const format = await getFormatter();

  const [todos, esperados, avaliados, indies] = await Promise.all([
    ou(buscarNovosJogos(4)),
    ou(buscarMaisEsperadosLancados(4)),
    ou(buscarMaisAvaliadosLancados(4)),
    ou(buscarIndiesLancados(4)),
  ]);

  if (todos.length === 0) return null;

  // UTC para o dia não voltar um para trás no horário do Brasil
  const preparar = (jogos: JogoDaLista[]) =>
    jogos.map((jogo) => ({
      id: jogo.id,
      title: jogo.title,
      slug: jogo.slug,
      coverImageId: jogo.coverImageId,
      detalhe: jogo.releasedAt
        ? format.dateTime(jogo.releasedAt, {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          })
        : null,
    }));

  return (
    <section
      aria-labelledby="lancamentos-titulo"
      className={classeCartao}
    >
      <div className="flex items-baseline justify-between">
        <h2 id="lancamentos-titulo" className="font-display text-lg font-bold">
          {t("lancamentos")}
        </h2>
        <Link href="/jogos" className="text-sm font-bold text-primaria-clara">
          {t("verMais")}
        </Link>
      </div>

      <AbasDeLancamentos
        rotuloDasAbas={t("abasDeLancamentos")}
        textoVazio={t("lancamentosVazio")}
        abas={[
          { chave: "todos", rotulo: t("abaTodos"), jogos: preparar(todos) },
          {
            chave: "esperados",
            rotulo: t("abaEsperados"),
            jogos: preparar(esperados),
          },
          {
            chave: "avaliados",
            rotulo: t("abaAvaliados"),
            jogos: preparar(avaliados),
          },
          { chave: "indie", rotulo: t("abaIndie"), jogos: preparar(indies) },
        ]}
      />
    </section>
  );
}
