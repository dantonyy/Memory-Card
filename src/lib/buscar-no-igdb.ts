import { consultarIgdb } from "./igdb";
import { TIPOS_DE_JOGO } from "./igdb-config";

export type JogoExterno = {
  igdbId: number;
  title: string;
  coverImageId: string;
  ano: number | null;
};

// Procura jogos direto no IGDB (inclusive os que ainda não estão no nosso catálogo).
// Só devolve os que têm capa e são de um dos tipos que aceitamos.
export async function buscarJogosNoIgdb(
  termo: string,
  limite = 4,
): Promise<JogoExterno[]> {
  // Aspas e barras quebrariam a consulta do IGDB
  const limpo = termo.replace(/["\\]/g, "").trim();
  if (limpo.length < 3) return [];

  const lista = await consultarIgdb<
    {
      id: number;
      name: string;
      first_release_date?: number;
      cover?: { image_id: string };
    }[]
  >(
    "games",
    `fields name, first_release_date, cover.image_id;
     where name ~ *"${limpo}"* & cover != null
       & game_type = (${TIPOS_DE_JOGO.join(", ")});
     sort hypes desc;
     limit ${limite + 6};`,
  );

  return lista
    .filter((jogo) => jogo.cover)
    .slice(0, limite)
    .map((jogo) => ({
      igdbId: jogo.id,
      title: jogo.name,
      coverImageId: jogo.cover!.image_id,
      ano: jogo.first_release_date
        ? new Date(jogo.first_release_date * 1000).getUTCFullYear()
        : null,
    }));
}
