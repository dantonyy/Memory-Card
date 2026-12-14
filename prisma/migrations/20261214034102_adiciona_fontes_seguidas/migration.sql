-- CreateTable
CREATE TABLE "source_follows" (
    "userId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "source_follows_pkey" PRIMARY KEY ("userId","sourceId")
);

-- AddForeignKey
ALTER TABLE "source_follows" ADD CONSTRAINT "source_follows_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
