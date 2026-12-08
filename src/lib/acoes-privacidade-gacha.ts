"use server";

import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// Liga ou desliga a visibilidade pública do histórico de desejos de uma conta.
// O filtro por userId garante que só o dono consegue alterar a própria conta.
export async function definirPrivacidadeDoHistorico(
  contaId: number,
  publico: boolean,
): Promise<{ ok: boolean }> {
  // Os argumentos vêm do navegador, então nunca confiamos no tipo declarado
  if (!Number.isInteger(contaId)) return { ok: false };

  const sessao = await obterSessao();
  if (!sessao) return { ok: false };

  const resultado = await prisma.gachaAccount.updateMany({
    where: { id: contaId, userId: sessao.user.id },
    data: { historyPublic: publico === true },
  });

  return { ok: resultado.count === 1 };
}
