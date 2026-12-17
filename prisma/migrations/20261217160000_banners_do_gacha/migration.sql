-- CreateTable
CREATE TABLE "gacha_banners" (
    "id" SERIAL NOT NULL,
    "game" "GachaGame" NOT NULL,
    "bannerId" TEXT NOT NULL,
    "bannerType" TEXT NOT NULL,
    "featuredItemId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gacha_banners_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "gacha_banners_game_bannerId_key" ON "gacha_banners"("game", "bannerId");
