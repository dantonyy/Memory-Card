-- AlterTable
ALTER TABLE "gacha_banners" ADD COLUMN     "manual" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rascunho" BOOLEAN NOT NULL DEFAULT false;
