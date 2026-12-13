import { prisma } from "./prisma";

// Apaga o que veio da conta Steam anterior (horas verificadas e conquistas), para
// ninguém vincular a conta de outra pessoa, importar e ficar com os badges.
// As horas mostradas na biblioteca continuam. SQL direto para não mexer no
// updatedAt, que ordena a biblioteca por "mudança recente".
export async function limparDadosDaSteam(userId: string): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "library_entries"
    SET "verifiedMinutes" = 0,
        "achievementsUnlocked" = NULL,
        "achievementsTotal" = NULL,
        "achievementsSyncedAt" = NULL
    WHERE "userId" = ${userId}
  `;
}
