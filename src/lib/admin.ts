import { prisma } from "./prisma";
import type { Papel } from "@/components/SeloDeCargo";
import { obterSessao } from "./sessao";

// O papel é lido do banco a cada vez: tirar o admin de alguém vale na hora.
export async function buscarMeuPapel(): Promise<Papel> {
  const sessao = await obterSessao();
  if (!sessao) return "USUARIO";
  const pessoa = await prisma.user.findUnique({
    where: { id: sessao.user.id },
    select: { papel: true },
  });
  return pessoa?.papel ?? "USUARIO";
}

export async function ehAdmin(): Promise<boolean> {
  return (await buscarMeuPapel()) === "ADMIN";
}

// Quem modera a Comunidade: moderadores e administradores
export async function ehModerador(): Promise<boolean> {
  return (await buscarMeuPapel()) !== "USUARIO";
}
