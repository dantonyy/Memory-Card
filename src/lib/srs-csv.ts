// Leitura do CSV exportado pelo Star Rail Station (starrailstation.com):
// engrenagem do Warp Tracker -> Developer Tools -> Export as CSV.
// Colunas: uid,id,rarity,time,banner,type,manual
// Atenção: a coluna "uid" é o id do salto no jogo, e não o UID da conta.
// Sem rede e sem banco. Tudo que vem do arquivo é tratado como não confiável.

import type { PullImportado } from "./uigf";

// Fica abaixo do limite de 1 MB das Server Actions (cerca de 12 mil saltos)
export const TAMANHO_MAXIMO_DO_CSV = 900_000;

// Nome e tipo ainda não vêm no CSV: são preenchidos depois, pelo id do item
export type SaltoDoCsv = Omit<PullImportado, "name" | "itemType">;

export type ResultadoDoCsv =
  | { ok: true; saltos: SaltoDoCsv[]; ignorados: number }
  | { ok: false; erro: "arquivo-grande" | "arquivo-invalido" };

const COLUNAS = ["uid", "id", "rarity", "time", "banner", "type", "manual"];
const MAIOR_ID = BigInt("9223372036854775807");
const HORARIO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

export function lerCsvDoStarRailStation(texto: string): ResultadoDoCsv {
  if (texto.length > TAMANHO_MAXIMO_DO_CSV) {
    return { ok: false, erro: "arquivo-grande" };
  }

  const linhas = texto
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((linha) => linha.trim() !== "");
  const cabecalho = linhas[0]?.split(",").map((coluna) => coluna.trim());
  if (!cabecalho || COLUNAS.some((nome, i) => cabecalho[i] !== nome)) {
    return { ok: false, erro: "arquivo-invalido" };
  }

  const saltos: SaltoDoCsv[] = [];
  const vistos = new Set<string>();
  let ignorados = 0;

  for (const linha of linhas.slice(1)) {
    const [registro, itemId, estrelas, horario, bannerId, tipo, manual] = linha
      .split(",")
      .map((valor) => valor.trim());
    const rarity = Number(estrelas);
    const pulledAt = new Date(horario ?? "");

    const valido =
      // Saltos digitados à mão no site não têm id verdadeiro do jogo
      manual === "false" &&
      /^\d{1,19}$/.test(registro ?? "") &&
      BigInt(registro) <= MAIOR_ID &&
      !vistos.has(registro) &&
      /^\d{1,10}$/.test(itemId ?? "") &&
      (rarity === 3 || rarity === 4 || rarity === 5) &&
      HORARIO.test(horario ?? "") &&
      !Number.isNaN(pulledAt.getTime()) &&
      /^\d{1,10}$/.test(bannerId ?? "") &&
      /^\d{1,3}$/.test(tipo ?? "");
    if (!valido) {
      ignorados++;
      continue;
    }

    vistos.add(registro);
    saltos.push({
      recordId: BigInt(registro),
      bannerType: tipo,
      bannerId,
      itemId,
      rarity,
      pulledAt,
    });
  }

  if (saltos.length === 0) return { ok: false, erro: "arquivo-invalido" };
  return { ok: true, saltos, ignorados };
}
