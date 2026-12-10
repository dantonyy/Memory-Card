"use server";

import { lerJogoDeEstatisticas } from "@/lib/guias-estatisticas";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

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
