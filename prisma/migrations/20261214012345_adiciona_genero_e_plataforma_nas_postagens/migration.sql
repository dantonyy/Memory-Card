-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "genreId" INTEGER,
ADD COLUMN     "platformId" INTEGER;

-- CreateIndex
CREATE INDEX "posts_genreId_createdAt_idx" ON "posts"("genreId", "createdAt");

-- CreateIndex
CREATE INDEX "posts_platformId_createdAt_idx" ON "posts"("platformId", "createdAt");

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "genres"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_platformId_fkey" FOREIGN KEY ("platformId") REFERENCES "platforms"("id") ON DELETE SET NULL ON UPDATE CASCADE;
