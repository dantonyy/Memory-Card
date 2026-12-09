-- AlterTable
ALTER TABLE "external_accounts" ADD COLUMN     "showOnProfile" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "gacha_accounts" ADD COLUMN     "showOnProfile" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "discordUsername" TEXT,
ADD COLUMN     "showDiscordOnProfile" BOOLEAN NOT NULL DEFAULT true;
