-- AlterTable
ALTER TABLE "library_entries" ADD COLUMN     "achievementsSyncedAt" TIMESTAMP(3),
ADD COLUMN     "achievementsTotal" INTEGER,
ADD COLUMN     "achievementsUnlocked" INTEGER;
