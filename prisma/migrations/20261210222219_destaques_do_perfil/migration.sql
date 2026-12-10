-- CreateTable
CREATE TABLE "perfil_destaques" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "posicao" INTEGER NOT NULL DEFAULT 0,
    "publico" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "perfil_destaques_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "perfil_destaques_userId_posicao_idx" ON "perfil_destaques"("userId", "posicao");

-- CreateIndex
CREATE UNIQUE INDEX "perfil_destaques_userId_tipo_key" ON "perfil_destaques"("userId", "tipo");

-- AddForeignKey
ALTER TABLE "perfil_destaques" ADD CONSTRAINT "perfil_destaques_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
