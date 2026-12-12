-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('USUARIO', 'MODERADOR', 'ADMIN');

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "papel" "Papel" NOT NULL DEFAULT 'USUARIO';
