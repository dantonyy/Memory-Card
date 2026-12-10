"use server";

import {
  destaqueDependeDoGenshin,
  lerTipoDeDestaque,
} from "@/lib/destaques";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// Fixa ou solta um card nos Destaques do perfil de quem está logado.
// O userId vem da sessão, nunca do que o navegador manda.
export async function definirDestaque(
  tipo: string,
  ativo: boolean,
): Promise<{ ok: boolean }> {
  // Os argumentos vêm do navegador, então nunca confiamos no tipo declarado
  const valido = lerTipoDeDestaque(tipo);
  if (!valido || typeof ativo !== "boolean") return { ok: false };

  const sessao = await obterSessao();
  if (!sessao) return { ok: false };
  const userId = sessao.user.id;

  if (!ativo) {
    await prisma.perfilDestaque.deleteMany({
      where: { userId, tipo: valido },
    });
    return { ok: true };
  }

  // Cards do Genshin só fazem sentido para quem tem conta de Genshin
  if (destaqueDependeDoGenshin(valido)) {
    const conta = await prisma.gachaAccount.findFirst({
      where: { userId, game: "GENSHIN" },
      select: { id: true },
    });
    if (!conta) return { ok: false };
  }

  // O card novo vai para o fim da fila (e nasce público, pelo padrão do banco)
  const ultimo = await prisma.perfilDestaque.aggregate({
    where: { userId },
    _max: { posicao: true },
  });

  await prisma.perfilDestaque.upsert({
    where: { userId_tipo: { userId, tipo: valido } },
    update: {},
    create: { userId, tipo: valido, posicao: (ultimo._max.posicao ?? -1) + 1 },
  });

  return { ok: true };
}

// Liga ou desliga a visibilidade pública de um card fixado. Usada com .bind(null, tipo)
// pelo cadeado: o userId vem da sessão, então só dá para mexer nos próprios cards.
export async function definirPrivacidadeDoDestaque(
  tipo: string,
  publico: boolean,
): Promise<{ ok: boolean }> {
  const valido = lerTipoDeDestaque(tipo);
  if (!valido || typeof publico !== "boolean") return { ok: false };

  const sessao = await obterSessao();
  if (!sessao) return { ok: false };

  const resultado = await prisma.perfilDestaque.updateMany({
    where: { userId: sessao.user.id, tipo: valido },
    data: { publico },
  });

  return { ok: resultado.count === 1 };
}
