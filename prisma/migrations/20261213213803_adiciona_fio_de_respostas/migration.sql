-- AlterTable
ALTER TABLE "post_replies" ADD COLUMN     "parentId" INTEGER;

-- AddForeignKey
ALTER TABLE "post_replies" ADD CONSTRAINT "post_replies_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "post_replies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
