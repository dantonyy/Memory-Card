"use server";

import {
  destaqueEhGeral,
  JOGO_DO_DESTAQUE,
  lerTipoDeDestaque,
  TIPOS_DE_DESTAQUE,
} from "@/lib/destaques";
import { JOGOS_COM_HISTORICO } from "@/lib/gacha-geral";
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

  // Card de um jogo só faz sentido para quem tem conta daquele jogo
  if (!destaqueEhGeral(valido)) {
    const conta = await prisma.gachaAccount.findFirst({
      where: { userId, game: JOGO_DO_DESTAQUE[valido] },
      select: { id: true },
    });
    if (!conta) return { ok: false };
  }

  // Cards gerais precisam de algum histórico importado
  if (destaqueEhGeral(valido)) {
    const conta = await prisma.gachaAccount.findFirst({
      where: {
        userId,
        game: { in: JOGOS_COM_HISTORICO },
        pulls: { some: {} },
      },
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

// Grava a nova ordem dos cards fixados (a posição na lista vira a posicao)
export async function reordenarDestaques(
  tipos: string[],
): Promise<{ ok: boolean }> {
  if (!Array.isArray(tipos) || tipos.length > TIPOS_DE_DESTAQUE.length) {
    return { ok: false };
  }
  const validos = tipos.flatMap((tipo) => lerTipoDeDestaque(tipo) ?? []);
  if (validos.length !== tipos.length || new Set(validos).size !== tipos.length) {
    return { ok: false };
  }

  const sessao = await obterSessao();
  if (!sessao) return { ok: false };
  const userId = sessao.user.id;

  // $transaction: ou grava todas as posições, ou nenhuma
  await prisma.$transaction(
    validos.map((tipo, posicao) =>
      prisma.perfilDestaque.updateMany({
        where: { userId, tipo },
        data: { posicao },
      }),
    ),
  );
  return { ok: true };
}
