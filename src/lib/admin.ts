import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

// O papel é lido do banco a cada vez: tirar o admin de alguém vale na hora.
export async function ehAdmin(): Promise<boolean> {
  const sessao = await obterSessao();
  if (!sessao) return false;
  const pessoa = await prisma.user.findUnique({
    where: { id: sessao.user.id },
    select: { papel: true },
  });
  return pessoa?.papel === "ADMIN";
}
