-- AlterTable
ALTER TABLE "user" ADD COLUMN     "removedGameIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[];
