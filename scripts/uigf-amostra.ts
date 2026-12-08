// Testa o leitor de UIGF com um arquivo de mentira (UIDs inventados).
// Não lê nada do disco e não grava nada.
//
// Uso: pnpm exec tsx scripts/uigf-amostra.ts

import assert from "node:assert/strict";
import { lerUigf, type ResultadoUigf } from "../src/lib/uigf";

const info = {
  export_timestamp: 1700000000,
  export_app: "teste",
  export_app_version: "1.0",
  version: "v4.0",
};

function contasDe(resultado: ResultadoUigf) {
  if (!resultado.ok) {
    throw new Error(`Esperava um arquivo válido, mas veio: ${resultado.erro}`);
  }
  return resultado.contas;
}

// --- Um arquivo com as três chaves ----------------------------------------

const genshin = {
  uid: "100000001",
  timezone: -5, // servidor da América do Norte
  lang: "pt-br",
  list: [
    // Fora de ordem de propósito. gacha_type 400 (banner de personagem 2) deve
    // virar 301, que é o uigf_gacha_type
    {
      uigf_gacha_type: "301",
      gacha_type: "400",
      item_id: "10000042",
      time: "2024-03-10 12:00:00",
      name: "Keqing",
      item_type: "Personagem",
      rank_type: "5",
      id: "1710000000000000003",
    },
    {
      uigf_gacha_type: "301",
      gacha_type: "301",
      item_id: "15101",
      time: "2024-03-10 11:59:58",
      name: "Arma de teste",
      item_type: "Arma",
      rank_type: "3",
      id: "1710000000000000001",
    },
    {
      uigf_gacha_type: "301",
      gacha_type: "301",
      item_id: "10000025",
      time: "2024-03-10 11:59:59",
      name: "Xingqiu",
      item_type: "Personagem",
      rank_type: "4",
      id: "1710000000000000002",
    },
    // Defeitos que devem ser descartados:
    // 1) id repetido
    {
      uigf_gacha_type: "301",
      gacha_type: "301",
      item_id: "10000025",
      time: "2024-03-10 11:59:59",
      rank_type: "4",
      id: "1710000000000000002",
    },
    // 2) sem rank_type (campo opcional no formato)
    {
      uigf_gacha_type: "301",
      gacha_type: "301",
      item_id: "15102",
      time: "2024-03-10 12:00:01",
      id: "1710000000000000004",
    },
    // 3) data impossível
    {
      uigf_gacha_type: "301",
      gacha_type: "301",
      item_id: "15103",
      time: "2024-02-31 10:00:00",
      rank_type: "3",
      id: "1710000000000000005",
    },
    // 4) id como número (perderia precisão)
    {
      uigf_gacha_type: "301",
      gacha_type: "301",
      item_id: "15104",
      time: "2024-03-10 12:00:02",
      rank_type: "3",
      id: 1710000000000000006,
    },
    // 5) id maior que o BigInt do banco aceita
    {
      uigf_gacha_type: "301",
      gacha_type: "301",
      item_id: "15105",
      time: "2024-03-10 12:00:03",
      rank_type: "3",
      id: "9999999999999999999",
    },
  ],
};

const hsr = {
  uid: "100000002",
  timezone: 8,
  list: [
    {
      gacha_type: "11",
      gacha_id: "2001",
      item_id: "1005",
      time: "2024-03-10 12:00:00",
      rank_type: "5",
      id: "1710000000000000010",
    },
  ],
};

const zzz = {
  uid: "100000003",
  timezone: 480, // alguns programas gravam o fuso em minutos
  list: [
    {
      gacha_type: "2",
      item_id: "1011",
      time: "2024-03-10 08:00:00",
      rank_type: "4", // S
      id: "1710000000000000020",
    },
    {
      gacha_type: "2",
      item_id: "1012",
      time: "2024-03-10 08:00:01",
      rank_type: "3", // A
      id: "1710000000000000021",
    },
    {
      gacha_type: "2",
      item_id: "1013",
      time: "2024-03-10 08:00:02",
      rank_type: "2", // B
      id: "1710000000000000022",
    },
  ],
};

const contas = contasDe(
  lerUigf(JSON.stringify({ info, hk4e: [genshin], hkrpg: [hsr], nap: [zzz] })),
);

assert.deepEqual(
  contas.map((conta) => conta.game),
  ["GENSHIN", "HSR", "ZZZ"],
);

// Genshin
const [g, h, z] = contas;
assert.equal(g.uid, "100000001");
assert.deepEqual(
  g.pulls.map((pull) => pull.recordId.toString()),
  ["1710000000000000001", "1710000000000000002", "1710000000000000003"],
  "os pulls devem sair do mais antigo para o mais novo",
);
assert.deepEqual(g.descartados, { semRaridade: 1, invalidos: 3, repetidos: 1 });
assert.ok(
  g.pulls.every((pull) => pull.bannerType === "301"),
  "no Genshin o banner vem do uigf_gacha_type (400 vira 301)",
);
assert.equal(g.pulls[0].pulledAt.toISOString(), "2024-03-10T16:59:58.000Z");
assert.equal(g.pulls[2].pulledAt.toISOString(), "2024-03-10T17:00:00.000Z");
assert.equal(g.pulls[2].rarity, 5);
assert.equal(g.pulls[2].name, "Keqing");

// Honkai: Star Rail
assert.equal(h.pulls.length, 1);
assert.equal(h.pulls[0].bannerType, "11");
assert.equal(h.pulls[0].bannerId, "2001");
assert.equal(h.pulls[0].rarity, 5);
assert.equal(h.pulls[0].pulledAt.toISOString(), "2024-03-10T04:00:00.000Z");

// Zenless Zone Zero: raridade 4/3/2 vira 5/4/3 e fuso em minutos vira horas
assert.deepEqual(
  z.pulls.map((pull) => pull.rarity),
  [5, 4, 3],
);
assert.equal(z.pulls[0].pulledAt.toISOString(), "2024-03-10T00:00:00.000Z");

// --- Erros ------------------------------------------------------------------

function erroDe(texto: string) {
  const resultado = lerUigf(texto);
  return resultado.ok ? "aceito" : resultado.erro;
}

assert.equal(
  erroDe(
    JSON.stringify({ info: { ...info, version: "v3.0" }, hk4e: [genshin] }),
  ),
  "versao-nao-suportada",
);
assert.equal(erroDe("{isto não é json"), "arquivo-invalido");
assert.equal(erroDe(JSON.stringify({ hk4e: [genshin] })), "arquivo-invalido");
assert.equal(erroDe(JSON.stringify({ info })), "sem-contas");
assert.equal(
  erroDe(JSON.stringify({ info, hk4e: [{ ...genshin, uid: "abc" }] })),
  "sem-contas",
);
assert.equal(erroDe("x".repeat(25 * 1024 * 1024 + 1)), "arquivo-grande");

// Um BOM no começo do arquivo (alguns programas gravam) não atrapalha
assert.equal(
  erroDe(`\uFEFF${JSON.stringify({ info, hk4e: [genshin] })}`),
  "aceito",
);

console.log("Todas as verificações do leitor de UIGF passaram.");
