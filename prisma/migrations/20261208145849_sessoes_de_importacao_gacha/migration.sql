-- CreateEnum
CREATE TYPE "GachaImportStatus" AS ENUM ('WAITING', 'RECEIVED', 'FETCHING', 'SAVING', 'DONE', 'FAILED');

-- CreateTable
CREATE TABLE "gacha_import_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "game" "GachaGame" NOT NULL,
    "codeHash" TEXT NOT NULL,
    "status" "GachaImportStatus" NOT NULL DEFAULT 'WAITING',
    "errorCode" TEXT,
    "currentBanner" TEXT,
    "pagesRead" INTEGER NOT NULL DEFAULT 0,
    "pullsRead" INTEGER NOT NULL DEFAULT 0,
    "pullsNew" INTEGER,
    "pullsKnown" INTEGER,
    "accountId" INTEGER,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gacha_import_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "gacha_import_sessions_codeHash_key" ON "gacha_import_sessions"("codeHash");

-- CreateIndex
CREATE INDEX "gacha_import_sessions_userId_createdAt_idx" ON "gacha_import_sessions"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "gacha_import_sessions_expiresAt_idx" ON "gacha_import_sessions"("expiresAt");

-- AddForeignKey
ALTER TABLE "gacha_import_sessions" ADD CONSTRAINT "gacha_import_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
