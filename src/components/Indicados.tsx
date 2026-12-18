import { classeCartao } from "./ui/estilos";
import { getTranslations } from "next-intl/server";
import { buscarIndicados } from "@/lib/biblioteca";
import { obterSessao } from "@/lib/sessao";
import { LinhaDeJogo } from "./LinhaDeJogo";

export async function Indicados() {
  const t = await getTranslations("Inicio");
  const sessao = await obterSessao();
  if (!sessao) return null;

  const indicados = await buscarIndicados(sessao.user.id);
  if (indicados.length === 0) return null;

  return (
    <section aria-labelledby="indicados-titulo" className={classeCartao}>
      <h2 id="indicados-titulo" className="font-display text-lg font-bold">
        {t("indicados")}
      </h2>
      <ul className="mt-3 flex flex-col gap-3">
        {indicados.map(({ jogo, genero }) => (
          <li key={jogo.id}>
            <LinhaDeJogo jogo={jogo} detalhe={t("porqueCurte", { genero })} />
          </li>
        ))}
      </ul>
    </section>
  );
}
