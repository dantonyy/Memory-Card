-- CreateEnum
CREATE TYPE "NoticeType" AS ENUM ('REPORT_RESULT', 'CONTENT_HIDDEN', 'CONTENT_RESTORED');

-- AlterEnum
ALTER TYPE "ReportOutcome" ADD VALUE 'DELETED';

-- DropForeignKey
ALTER TABLE "reports" DROP CONSTRAINT "reports_postId_fkey";

-- DropForeignKey
ALTER TABLE "reports" DROP CONSTRAINT "reports_replyId_fkey";

-- AlterTable
ALTER TABLE "reports" ADD COLUMN     "excerpt" TEXT,
ADD COLUMN     "onReply" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reporterMessage" TEXT,
ADD COLUMN     "targetUserId" TEXT,
ALTER COLUMN "postId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "moderation_notices" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NoticeType" NOT NULL,
    "outcome" "ReportOutcome",
    "reason" "ReportReason",
    "excerpt" TEXT NOT NULL,
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "moderation_notices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "moderation_notices_userId_createdAt_idx" ON "moderation_notices"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "reports_reporterId_createdAt_idx" ON "reports"("reporterId", "createdAt");

-- CreateIndex
CREATE INDEX "reports_targetUserId_createdAt_idx" ON "reports"("targetUserId", "createdAt");

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_replyId_fkey" FOREIGN KEY ("replyId") REFERENCES "post_replies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "moderation_notices" ADD CONSTRAINT "moderation_notices_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
