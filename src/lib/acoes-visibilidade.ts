"use server";

import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

export type AlvoDeVisibilidade =
  | { tipo: "discord" }
  | { tipo: "steam" }
  | { tipo: "gacha"; id: number };

// Liga ou desliga uma conexão no perfil público. Só mexe em conexões da própria
// pessoa logada: o userId vem da sessão, nunca do que o navegador manda.
export async function definirVisibilidadeDaConexao(
  alvo: AlvoDeVisibilidade,
  visivel: boolean,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao || typeof visivel !== "boolean") return { ok: false };
  const userId = sessao.user.id;

  switch (alvo?.tipo) {
    case "discord": {
      await prisma.user.update({
        where: { id: userId },
        data: { showDiscordOnProfile: visivel },
      });
      return { ok: true };
    }
    case "steam": {
      const resultado = await prisma.externalAccount.updateMany({
        where: { userId, provider: "STEAM" },
        data: { showOnProfile: visivel },
      });
      return { ok: resultado.count > 0 };
    }
    case "gacha": {
      if (!Number.isInteger(alvo.id)) return { ok: false };
      const resultado = await prisma.gachaAccount.updateMany({
        where: { id: alvo.id, userId },
        data: { showOnProfile: visivel },
      });
      return { ok: resultado.count > 0 };
    }
    default:
      return { ok: false };
  }
}
