-- AlterTable
ALTER TABLE "user" ADD COLUMN     "seenUpdateId" INTEGER;

-- CreateTable
CREATE TABLE "site_update" (
    "id" SERIAL NOT NULL,
    "version" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "site_update_pkey" PRIMARY KEY ("id")
);
