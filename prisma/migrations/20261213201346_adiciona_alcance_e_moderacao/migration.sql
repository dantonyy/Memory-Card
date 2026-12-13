-- CreateEnum
CREATE TYPE "ReachKind" AS ENUM ('SHARE', 'VISIT');

-- CreateEnum
CREATE TYPE "ReportReason" AS ENUM ('SPAM', 'OFFENSIVE', 'SPOILER', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportOutcome" AS ENUM ('HIDDEN', 'DISMISSED');

-- AlterTable
ALTER TABLE "post_replies" ADD COLUMN     "hiddenAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "hiddenAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "post_reach" (
    "postId" INTEGER NOT NULL,
    "kind" "ReachKind" NOT NULL,
    "visitor" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_reach_pkey" PRIMARY KEY ("postId","kind","visitor","day")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" SERIAL NOT NULL,
    "reporterId" TEXT NOT NULL,
    "postId" INTEGER NOT NULL,
    "replyId" INTEGER,
    "reason" "ReportReason" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolvedById" TEXT,
    "outcome" "ReportOutcome",

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reports_resolvedAt_createdAt_idx" ON "reports"("resolvedAt", "createdAt");

-- CreateIndex
CREATE INDEX "reports_postId_replyId_idx" ON "reports"("postId", "replyId");

-- AddForeignKey
ALTER TABLE "post_reach" ADD CONSTRAINT "post_reach_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_replyId_fkey" FOREIGN KEY ("replyId") REFERENCES "post_replies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
