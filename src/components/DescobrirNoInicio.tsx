import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  buscarEmBreve,
  buscarIndiesLancados,
  buscarMaisAvaliadosLancados,
  buscarMaisEsperadosLancados,
  buscarNovosJogos,
} from "@/lib/jogos";
import { AbasDeDescobrir } from "./AbasDeDescobrir";
import { CartaoJogo } from "./CartaoJogo";

const POR_ABA = 10;

// Se uma lista falhar (o IGDB fora do ar, por exemplo), só ela some
async function ou<T>(promessa: Promise<T[]>): Promise<T[]> {
  try {
    return await promessa;
  } catch {
    return [];
  }
}

// Fileira de capas com abas: lançamentos, em breve e os mais esperados, avaliados e indies
export async function DescobrirNoInicio() {
  const t = await getTranslations("Inicio");

  const [lancados, emBreve, esperados, avaliados, indies] = await Promise.all([
    ou(buscarNovosJogos(POR_ABA)),
    ou(buscarEmBreve(POR_ABA)),
    ou(buscarMaisEsperadosLancados(POR_ABA)),
    ou(buscarMaisAvaliadosLancados(POR_ABA)),
    ou(buscarIndiesLancados(POR_ABA)),
  ]);

  const listas = [
    { chave: "lancamentos", rotulo: t("lancamentos"), jogos: lancados },
    { chave: "embreve", rotulo: t("emBreve"), jogos: emBreve },
    { chave: "esperados", rotulo: t("abaEsperados"), jogos: esperados },
    { chave: "avaliados", rotulo: t("abaAvaliados"), jogos: avaliados },
    { chave: "indie", rotulo: t("abaIndie"), jogos: indies },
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
    <section
      aria-labelledby="descobrir-titulo"
      className="rounded-cartao bg-cartao p-3.5 md:p-5"
    >
      <div className="flex items-baseline justify-between">
        <h2 id="descobrir-titulo" className="font-display text-xl font-bold">
          {t("descobrir")}
        </h2>
        <Link href="/jogos" className="text-sm font-bold text-primaria-clara">
          {t("verMais")}
        </Link>
      </div>

      <AbasDeDescobrir abas={abas} textoVazio={t("lancamentosVazio")} />
    </section>
  );
}
