import { getTranslations } from "next-intl/server";
import { buscarEmAlta, buscarMaisAvaliados } from "@/lib/jogos";
import { AbasLaterais } from "./AbasLaterais";
import { ChipNota } from "./ChipNota";
import { LinhaDeJogo } from "./LinhaDeJogo";

export async function TopJogos() {
  const t = await getTranslations("Inicio");
  const [avaliados, emAlta] = await Promise.all([
    buscarMaisAvaliados(),
    buscarEmAlta(),
  ]);

  const lista = (jogos: typeof avaliados) => (
    <ul className="flex flex-col gap-3">
      {jogos.map((jogo) => (
        <li key={jogo.id}>
          <LinhaDeJogo
            jogo={jogo}
            detalhe={t("avaliacoes", { count: jogo.totalRatingCount ?? 0 })}
            direita={
              jogo.totalRating != null && <ChipNota nota={jogo.totalRating} />
            }
          />
        </li>
      ))}
    </ul>
  );

  return (
    <AbasLaterais
      abas={[
        { rotulo: t("maisAvaliados"), conteudo: lista(avaliados) },
        { rotulo: t("emAlta"), conteudo: lista(emAlta) },
      ]}
    />
  );
}
