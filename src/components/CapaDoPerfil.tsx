import { urlCapa } from "@/lib/jogos";
import {
  FUNDO_DOS_GRADIENTES,
  GRADIENTE_PADRAO,
  lerCapa,
  urlDaImagemIgdb,
} from "@/lib/capa-do-perfil";
import { prisma } from "@/lib/prisma";
import { FundoDaPagina } from "./FundoDaPagina";

// Fundo da página do perfil: a capa escolhida pela pessoa, na janela inteira.
// Não ocupa espaço no layout (o desenho vai para o <body>).
export async function CapaDoPerfil({
  params,
}: {
  params: Promise<{ usuario: string }>;
}) {
  const { usuario } = await params;
  const pessoa = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { capa: true },
  });
  // Se a pessoa não existe, o cabeçalho já mostrou o 404.
  if (!pessoa) return null;

  const lida = lerCapa(pessoa.capa);

  const jogo =
    lida?.tipo === "jogo"
      ? await prisma.game.findUnique({
          where: { id: lida.jogoId },
          select: { coverImageId: true },
        })
      : null;

  // Arte oficial é larga e aparece nítida; capa de jogo é vertical, então é
  // ampliada e desfocada; sem nenhuma das duas, um gradiente.
  if (lida?.tipo === "arte") {
    return (
      <FundoDaPagina
        imagem={urlDaImagemIgdb(lida.imagemId, "t_1080p")}
        nitida
      />
    );
  }
  if (jogo?.coverImageId) {
    return <FundoDaPagina imagem={urlCapa(jogo.coverImageId, "t_720p")} />;
  }

  const gradiente = lida?.tipo === "gradiente" ? lida.chave : GRADIENTE_PADRAO;
  return <FundoDaPagina gradiente={FUNDO_DOS_GRADIENTES[gradiente]} />;
}
