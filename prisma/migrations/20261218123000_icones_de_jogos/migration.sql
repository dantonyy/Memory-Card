-- CreateTable
CREATE TABLE "game_icons" (
    "id" SERIAL NOT NULL,
    "gameId" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "rarity" INTEGER,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_icons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "game_icons_gameId_idx" ON "game_icons"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "game_icons_gameId_key_key" ON "game_icons"("gameId", "key");

-- AddForeignKey
ALTER TABLE "game_icons" ADD CONSTRAINT "game_icons_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
