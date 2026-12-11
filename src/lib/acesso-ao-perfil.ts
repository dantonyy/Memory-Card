import { prisma } from "./prisma";

// Dado pessoal (depende de quem está olhando): sem 'use cache'.

// Quem pode ver o conteúdo completo de um perfil (vitrine, biblioteca, estatísticas,
// listas de seguidores): perfil público, o próprio dono, ou quem o dono já aceitou.
// Num perfil privado, os outros veem só o cabeçalho.
export async function buscarAcessoAoPerfil(
  dono: { id: string; profilePublic: boolean },
  meuId: string | null,
): Promise<{ pode: boolean; pedidoEnviado: boolean }> {
  if (dono.profilePublic || meuId === dono.id) {
    return { pode: true, pedidoEnviado: false };
  }
  if (!meuId) return { pode: false, pedidoEnviado: false };

  const ligacao = await prisma.follow.findUnique({
    where: {
      followerId_followingId: { followerId: meuId, followingId: dono.id },
    },
    select: { status: true },
  });
  return {
    pode: ligacao?.status === "ACCEPTED",
    pedidoEnviado: ligacao?.status === "PENDING",
  };
}
