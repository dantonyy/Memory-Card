-- CreateTable
CREATE TABLE "perfil_estatisticas" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "jogo" TEXT NOT NULL,
    "posicao" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "perfil_estatisticas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "perfil_estatisticas_userId_posicao_idx" ON "perfil_estatisticas"("userId", "posicao");

-- CreateIndex
CREATE UNIQUE INDEX "perfil_estatisticas_userId_jogo_key" ON "perfil_estatisticas"("userId", "jogo");

-- AddForeignKey
ALTER TABLE "perfil_estatisticas" ADD CONSTRAINT "perfil_estatisticas_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Quem ja tem conta de Genshin ganha a guia do Genshin nas Estatisticas
INSERT INTO "perfil_estatisticas" ("userId", "jogo", "posicao")
SELECT DISTINCT "userId", 'GENSHIN', 0 FROM "gacha_accounts" WHERE "game" = 'GENSHIN';
