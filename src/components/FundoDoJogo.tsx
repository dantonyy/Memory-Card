import { urlDaImagemIgdb } from "@/lib/capa-do-perfil";
import { buscarArteDoJogo, urlCapa } from "@/lib/jogos";
import { FundoDaPagina } from "./FundoDaPagina";

// Fundo da página do jogo: a arte oficial (larga e nítida). Jogo sem arte usa a
// própria capa, desfocada.
export async function FundoDoJogo({
  igdbId,
  capaId,
}: {
  igdbId: number;
  capaId: string | null;
}) {
  const arte = await buscarArteDoJogo(igdbId);

  if (arte) {
    return (
      <FundoDaPagina imagem={urlDaImagemIgdb(arte, "t_1080p")} nitida />
    );
  }
  return capaId ? (
    <FundoDaPagina imagem={urlCapa(capaId, "t_720p")} />
  ) : null;
}
