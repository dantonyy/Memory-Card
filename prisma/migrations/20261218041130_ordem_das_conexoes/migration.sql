-- AlterTable
ALTER TABLE "user" ADD COLUMN     "conexoesOrdem" TEXT[] DEFAULT ARRAY[]::TEXT[];
