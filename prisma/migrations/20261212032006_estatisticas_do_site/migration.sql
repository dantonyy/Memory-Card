-- AlterTable
ALTER TABLE "user" ADD COLUMN     "lastSeenAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "site_stat_daily" (
    "dia" DATE NOT NULL,
    "usuarios" INTEGER NOT NULL DEFAULT 0,
    "novosUsuarios" INTEGER NOT NULL DEFAULT 0,
    "ativos1d" INTEGER NOT NULL DEFAULT 0,
    "ativos7d" INTEGER NOT NULL DEFAULT 0,
    "ativos30d" INTEGER NOT NULL DEFAULT 0,
    "jogosNoCatalogo" INTEGER NOT NULL DEFAULT 0,
    "entradasBiblioteca" INTEGER NOT NULL DEFAULT 0,
    "zerados" INTEGER NOT NULL DEFAULT 0,
    "horasJogadas" INTEGER NOT NULL DEFAULT 0,
    "avaliacoes" INTEGER NOT NULL DEFAULT 0,
    "contasSteam" INTEGER NOT NULL DEFAULT 0,
    "contasDiscord" INTEGER NOT NULL DEFAULT 0,
    "contasGacha" INTEGER NOT NULL DEFAULT 0,
    "pullsImportados" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_stat_daily_pkey" PRIMARY KEY ("dia")
);

-- CreateIndex
CREATE INDEX "user_lastSeenAt_idx" ON "user"("lastSeenAt");
