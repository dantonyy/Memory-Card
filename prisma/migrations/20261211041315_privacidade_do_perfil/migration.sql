-- AlterTable
ALTER TABLE "user" ADD COLUMN     "activityPublic" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "libraryPublic" BOOLEAN NOT NULL DEFAULT true;
