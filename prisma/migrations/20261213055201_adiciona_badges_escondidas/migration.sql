-- AlterTable
ALTER TABLE "user" ADD COLUMN     "hiddenBadges" TEXT[] DEFAULT ARRAY[]::TEXT[];
