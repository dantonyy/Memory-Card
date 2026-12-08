-- CreateEnum
CREATE TYPE "GachaGame" AS ENUM ('GENSHIN', 'HSR', 'ZZZ', 'WUWA');

-- CreateEnum
CREATE TYPE "GachaSource" AS ENUM ('ENKA', 'MANUAL');

-- CreateTable
CREATE TABLE "gacha_accounts" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "game" "GachaGame" NOT NULL,
    "uid" TEXT NOT NULL,
    "region" TEXT,
    "source" "GachaSource" NOT NULL,
    "nickname" TEXT,
    "level" INTEGER,
    "details" JSONB,
    "fetchedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gacha_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "gacha_accounts_userId_idx" ON "gacha_accounts"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "gacha_accounts_userId_game_uid_key" ON "gacha_accounts"("userId", "game", "uid");

-- AddForeignKey
ALTER TABLE "gacha_accounts" ADD CONSTRAINT "gacha_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
