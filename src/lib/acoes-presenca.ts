"use server";

import { garantirFotoDeHoje } from "@/lib/estatisticas-do-site";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

const UMA_HORA_EM_MS = 60 * 60 * 1000;

// Marca que a pessoa logada abriu o site agora (campo lastSeenAt). Serve só para contar
// usuários ativos nas estatísticas do site. Faz no máximo 1 gravação por hora por pessoa:
// se lastSeenAt for recente, o banco nem altera a linha. O userId vem da sessão, nunca do
// que o navegador manda. Também mantém a foto diária das estatísticas do site em dia.
export async function marcarPresenca(): Promise<void> {
  const sessao = await obterSessao();
  if (!sessao) return;

  const limite = new Date(Date.now() - UMA_HORA_EM_MS);
  await prisma.user.updateMany({
    where: {
      id: sessao.user.id,
      OR: [{ lastSeenAt: null }, { lastSeenAt: { lt: limite } }],
    },
    data: { lastSeenAt: new Date() },
  });

  // Aproveita a visita para manter em dia a foto diária dos números do site
  await garantirFotoDeHoje();
}
