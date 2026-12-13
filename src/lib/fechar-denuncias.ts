import { prisma } from "./prisma";

// Chamado logo antes de apagar: as denúncias pendentes são encerradas
// e quem denunciou fica sabendo
export async function fecharDenunciasDoApagado(onde: {
  postId?: number;
  replyId?: number;
}) {
  const pendentes = await prisma.report.findMany({
    where: { ...onde, resolvedAt: null },
    select: { id: true, reporterId: true, excerpt: true },
  });
  if (pendentes.length === 0) return;

  await prisma.report.updateMany({
    where: { id: { in: pendentes.map((d) => d.id) } },
    data: { resolvedAt: new Date(), outcome: "DELETED" },
  });
  await prisma.moderationNotice.createMany({
    data: pendentes.map((d) => ({
      userId: d.reporterId,
      type: "REPORT_RESULT" as const,
      outcome: "DELETED" as const,
      excerpt: d.excerpt ?? "",
    })),
  });
}
