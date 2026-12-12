-- Horas confirmadas pela Steam, separadas das que a pessoa digita
ALTER TABLE "library_entries" ADD COLUMN "verifiedMinutes" INTEGER NOT NULL DEFAULT 0;

-- O que já veio da Steam e não foi editado continua verificado
UPDATE "library_entries" SET "verifiedMinutes" = "minutesPlayed" WHERE "playtimeSource" = 'STEAM';
