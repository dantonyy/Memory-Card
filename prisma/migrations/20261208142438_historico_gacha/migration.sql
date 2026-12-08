-- AlterEnum
ALTER TYPE "GachaGame" ADD VALUE 'ENDFIELD';

-- AlterTable
ALTER TABLE "gacha_accounts" ADD COLUMN     "historyImportedAt" TIMESTAMP(3),
ADD COLUMN     "historyPublic" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "gacha_pulls" (
    "id" SERIAL NOT NULL,
    "accountId" INTEGER NOT NULL,
    "recordId" BIGINT NOT NULL,
    "bannerType" TEXT NOT NULL,
    "bannerId" TEXT,
    "itemId" TEXT NOT NULL,
    "name" TEXT,
    "itemType" TEXT,
    "rarity" INTEGER NOT NULL,
    "pulledAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gacha_pulls_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "gacha_pulls_accountId_bannerType_recordId_idx" ON "gacha_pulls"("accountId", "bannerType", "recordId");

-- CreateIndex
CREATE UNIQUE INDEX "gacha_pulls_accountId_recordId_key" ON "gacha_pulls"("accountId", "recordId");

-- AddForeignKey
ALTER TABLE "gacha_pulls" ADD CONSTRAINT "gacha_pulls_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "gacha_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
