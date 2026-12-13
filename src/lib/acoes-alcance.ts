"use server";

import { CANAIS } from "./alcance";
import { filtroDeVisibilidade } from "./buscar-postagens";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

// Anota um compartilhamento ou uma visita pelo link. Vale também sem login.
export async function registrarAlcance(
  postId: number,
  tipo: "SHARE" | "VISIT",
  canal: string,
  navegador: string,
): Promise<void> {
  if (
    !Number.isInteger(postId) ||
    (tipo !== "SHARE" && tipo !== "VISIT") ||
    !CANAIS.some((valor) => valor === canal) ||
    typeof navegador !== "string" ||
    !/^[a-z0-9]{8,64}$/.test(navegador)
  ) {
    return;
  }

  const sessao = await obterSessao();
  const meuId = sessao?.user.id ?? null;
  const post = await prisma.post.findFirst({
    where: { id: postId, ...filtroDeVisibilidade(meuId) },
    select: { authorId: true },
  });
  // O próprio autor não conta
  if (!post || post.authorId === meuId) return;

  const day = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());

  await prisma.postReach.createMany({
    data: [
      {
        postId,
        kind: tipo,
        visitor: meuId ?? `anon:${navegador}`,
        day,
        channel: canal,
      },
    ],
    skipDuplicates: true,
  });
}
