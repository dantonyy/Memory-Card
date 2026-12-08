-- CreateTable
CREATE TABLE "gacha_items" (
    "id" SERIAL NOT NULL,
    "game" "GachaGame" NOT NULL,
    "nameKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "rarity" INTEGER NOT NULL,
    "standardSince" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gacha_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "gacha_items_game_nameKey_key" ON "gacha_items"("game", "nameKey");


-- Dados iniciais: itens 5★ do banner padrão do Genshin Impact.
-- standardSince = quando o item entrou no banner padrão (2020-09-28 = lançamento do jogo).
INSERT INTO "gacha_items" ("game", "nameKey", "name", "itemType", "rarity", "standardSince", "updatedAt") VALUES
  ('GENSHIN', 'jean', 'Jean', 'Character', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'diluc', 'Diluc', 'Character', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'mona', 'Mona', 'Character', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'keqing', 'Keqing', 'Character', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'qiqi', 'Qiqi', 'Character', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'tighnari', 'Tighnari', 'Character', 5, '2022-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'dehya', 'Dehya', 'Character', 5, '2023-04-12 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'yumemizukimizuki', 'Yumemizuki Mizuki', 'Character', 5, '2025-03-26 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'amosbow', 'Amos'' Bow', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'aquilafavonia', 'Aquila Favonia', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'lostprayertothesacredwinds', 'Lost Prayer to the Sacred Winds', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'skywardatlas', 'Skyward Atlas', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'skywardblade', 'Skyward Blade', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'skywardharp', 'Skyward Harp', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'skywardpride', 'Skyward Pride', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'skywardspine', 'Skyward Spine', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'primordialjadewingedspear', 'Primordial Jade Winged-Spear', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP),
  ('GENSHIN', 'wolfsgravestone', 'Wolf''s Gravestone', 'Weapon', 5, '2020-09-28 00:00:00', CURRENT_TIMESTAMP)
ON CONFLICT ("game", "nameKey") DO NOTHING;