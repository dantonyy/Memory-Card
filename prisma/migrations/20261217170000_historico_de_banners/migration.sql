-- AlterTable
ALTER TABLE "gacha_banners" ADD COLUMN     "featuredFourIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "gacha_items" ADD COLUMN     "itemId" TEXT;
