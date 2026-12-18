import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarEmBreve, buscarNovosJogos } from "@/lib/jogos";
import { AbasDeDescobrir } from "./AbasDeDescobrir";
import { CartaoJogo } from "./CartaoJogo";

const POR_ABA = 12;

// Se uma lista falhar (o IGDB fora do ar, por exemplo), só ela some
async function ou<T>(promessa: Promise<T[]>): Promise<T[]> {
  try {
    return await promessa;
  } catch {
    return [];
  }
}

// "Novos jogos" (canvas Aurora): fileira de capas com a data, com duas abas:
// os lançamentos recentes e os que vêm aí. As outras listas ficam na página Jogos.
export async function DescobrirNoInicio() {
  const t = await getTranslations("Inicio");

  const [lancados, emBreve] = await Promise.all([
    ou(buscarNovosJogos(POR_ABA)),
    ou(buscarEmBreve(POR_ABA)),
  ]);

  const listas = [
    { chave: "lancamentos", rotulo: t("lancamentos"), jogos: lancados },
    { chave: "embreve", rotulo: t("emBreve"), jogos: emBreve },
  ].filter((lista) => lista.jogos.length > 0);

  if (listas.length === 0) return null;

  const abas = listas.map((lista) => ({
    chave: lista.chave,
    rotulo: lista.rotulo,
    cartoes: lista.jogos.map((jogo) => ({
      id: jogo.id,
      conteudo: <CartaoJogo jogo={jogo} lancamento={jogo.releasedAt} />,
    })),
  }));

  return (
    <section aria-labelledby="novos-jogos-titulo" className="flex min-w-0 flex-col">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="novos-jogos-titulo" className="font-display text-[22px]">
          {t("novosJogos")}
        </h2>
        <Link
          href="/jogos"
          className="shrink-0 text-[13px] font-semibold text-primaria-clara hover:underline"
        >
          {t("verMais")}
        </Link>
      </div>

      <AbasDeDescobrir abas={abas} textoVazio={t("lancamentosVazio")} />
    </section>
  );
}
