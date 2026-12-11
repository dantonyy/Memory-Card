"use server";

import { definirStatus } from "@/lib/acoes-biblioteca";
import { SLUG_DO_JOGO } from "@/lib/gacha-jogos";
import { lerJogoDeEstatisticas } from "@/lib/guias-estatisticas";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// Põe na biblioteca de quem está logado um dos jogos que têm Estatísticas
// (como "Jogando"). Se o jogo já estava na biblioteca, nada muda.
export async function adicionarJogoDeEstatisticasABiblioteca(
  jogo: string,
): Promise<{ ok: boolean }> {
  const valido = lerJogoDeEstatisticas(jogo);
  if (!valido) return { ok: false };

  const sessao = await obterSessao();
  if (!sessao) return { ok: false };

  const game = await prisma.game.findUnique({
    where: { slug: SLUG_DO_JOGO[valido] },
    select: { id: true },
  });
  if (!game) return { ok: false };

  const existente = await prisma.libraryEntry.findUnique({
    where: { userId_gameId: { userId: sessao.user.id, gameId: game.id } },
    select: { id: true },
  });
  if (existente) return { ok: true };

  const resultado = await definirStatus(game.id, "PLAYING");
  return { ok: resultado.ok };
}

// Adiciona ou tira uma guia da aba Estatísticas do perfil de quem está logado.
// O userId vem da sessão, nunca do que o navegador manda.
export async function definirGuiaDeEstatisticas(
  jogo: string,
  ativo: boolean,
): Promise<{ ok: boolean }> {
  // Os argumentos vêm do navegador, então nunca confiamos no tipo declarado
  const valido = lerJogoDeEstatisticas(jogo);
  if (!valido || typeof ativo !== "boolean") return { ok: false };

  const sessao = await obterSessao();
  if (!sessao) return { ok: false };
  const userId = sessao.user.id;

  if (!ativo) {
    await prisma.perfilEstatistica.deleteMany({
      where: { userId, jogo: valido },
    });
    return { ok: true };
  }

  // Só dá para adicionar um jogo que a pessoa tem conectado
  const conta = await prisma.gachaAccount.findFirst({
    where: { userId, game: valido },
    select: { id: true },
  });
  if (!conta) return { ok: false };

  // A guia nova vai para o fim da fila
  const ultima = await prisma.perfilEstatistica.aggregate({
    where: { userId },
    _max: { posicao: true },
  });

  await prisma.perfilEstatistica.upsert({
    where: { userId_jogo: { userId, jogo: valido } },
    update: {},
    create: { userId, jogo: valido, posicao: (ultima._max.posicao ?? -1) + 1 },
  });

  return { ok: true };
}
