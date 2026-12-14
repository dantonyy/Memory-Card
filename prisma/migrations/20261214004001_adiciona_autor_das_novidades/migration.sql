-- AlterTable
ALTER TABLE "site_update" ADD COLUMN     "authorId" TEXT;

-- AddForeignKey
ALTER TABLE "site_update" ADD CONSTRAINT "site_update_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
