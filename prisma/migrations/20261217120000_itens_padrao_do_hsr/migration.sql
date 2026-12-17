-- Itens 5★ do banner padrão do Honkai: Star Rail (liberam o 50/50 do HSR).
-- standardSince = lançamento do jogo (2023-04-26).
-- O item pode já existir (criado pela sincronia a partir dos desejos importados):
-- nesse caso só marcamos a data, sem mexer no ícone.
INSERT INTO "gacha_items" ("game", "nameKey", "name", "itemType", "rarity", "standardSince", "updatedAt") VALUES
  ('HSR', 'bailu', 'Bailu', 'Character', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'bronya', 'Bronya', 'Character', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'clara', 'Clara', 'Character', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'gepard', 'Gepard', 'Character', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'himeko', 'Himeko', 'Character', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'welt', 'Welt', 'Character', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'yanqing', 'Yanqing', 'Character', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'nightonthemilkyway', 'Night on the Milky Way', 'Light Cone', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'somethingirreplaceable', 'Something Irreplaceable', 'Light Cone', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'butthebattleisntover', 'But the Battle Isn''t Over', 'Light Cone', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'inthenameoftheworld', 'In the Name of the World', 'Light Cone', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'momentofvictory', 'Moment of Victory', 'Light Cone', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'sleeplikethedead', 'Sleep Like the Dead', 'Light Cone', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP),
  ('HSR', 'timewaitsfornoone', 'Time Waits for No One', 'Light Cone', 5, '2023-04-26 00:00:00', CURRENT_TIMESTAMP)
ON CONFLICT ("game", "nameKey") DO UPDATE
  SET "standardSince" = EXCLUDED."standardSince", "updatedAt" = CURRENT_TIMESTAMP;
