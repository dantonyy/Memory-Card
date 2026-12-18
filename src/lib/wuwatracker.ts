// Leitura do arquivo JSON que o WuWa Tracker (wuwatracker.com) exporta em
// Configurações > Dados. Sem rede e sem banco: recebe o texto, valida e devolve os
// desejos. Tudo que vem do arquivo é tratado como não confiável.
//
// O arquivo tem o histórico completo que a pessoa já importou lá (a API do jogo só
// guarda cerca de 6 meses). Cada desejo traz: banner (cardPoolType), id do item
// (resourceId), raridade (qualityLevel), nome em inglês, horário em UTC e "group",
// a posição dentro da decena (1 = o primeiro desejo feito, 10 = o último).

import { BANNERS_DO_WUWA, idDoDesejo } from "./wuwa-historico";
import type { PullImportado } from "./uigf";

// Fica abaixo do limite de 1 MB das Server Actions
export const TAMANHO_MAXIMO_DO_WUWATRACKER = 900_000;
const MAXIMO_DE_DESEJOS = 60_000;
const MAXIMO_POR_GRUPO = 99;

export type DesejoDoTracker = {
  bannerType: string;
  itemId: string;
  name: string;
  itemType: "Character" | "Weapon";
  rarity: number;
  pulledAt: Date;
  segundos: number;
  grupo: number;
};

export type ResultadoDoTracker =
  | {
      ok: true;
      uid: string;
      desejos: DesejoDoTracker[];
      // Banners que o Memory Card ainda não lê (jornadas, colaborações...)
      ignoradosPorBanner: number;
    }
  | { ok: false; erro: "arquivo-grande" | "arquivo-invalido" };

function objeto(valor: unknown): Record<string, unknown> | null {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

// Aceita "2026-12-18T04:58:25+00:00" e "2024-07-22T15:30:25Z". Sem fuso = inválido
// (o tracker sempre manda UTC; adivinhar o fuso estragaria os horários).
function lerHorarioUtc(valor: unknown): Date | null {
  if (typeof valor !== "string") return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(valor)) {
    return null;
  }
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? null : data;
}

export function lerArquivoDoWuwaTracker(texto: string): ResultadoDoTracker {
  if (texto.length > TAMANHO_MAXIMO_DO_WUWATRACKER) {
    return { ok: false, erro: "arquivo-grande" };
  }
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto.replace(/^\uFEFF/, ""));
  } catch {
    return { ok: false, erro: "arquivo-invalido" };
  }
  const raiz = objeto(bruto);
  const uid = String(raiz?.playerId ?? "").trim();
  const lista = raiz?.pulls;
  if (!raiz || !/^\d{6,12}$/.test(uid) || !Array.isArray(lista)) {
    return { ok: false, erro: "arquivo-invalido" };
  }
  if (lista.length > MAXIMO_DE_DESEJOS) {
    return { ok: false, erro: "arquivo-invalido" };
  }

  const desejos: DesejoDoTracker[] = [];
  let ignoradosPorBanner = 0;
  for (const item of lista) {
    const p = objeto(item);
    if (!p) return { ok: false, erro: "arquivo-invalido" };

    const banner = String(p.cardPoolType ?? "");
    const idDoItem = String(p.resourceId ?? "").trim();
    const raridade = Number(p.qualityLevel);
    const nome = typeof p.name === "string" ? p.name.trim().slice(0, 80) : "";
    const horario = lerHorarioUtc(p.time);
    const grupo = Number(p.group);

    if (
      !/^\d{1,12}$/.test(idDoItem) ||
      !Number.isInteger(raridade) ||
      raridade < 3 ||
      raridade > 5 ||
      nome === "" ||
      !horario ||
      !Number.isInteger(grupo) ||
      grupo < 1 ||
      grupo > MAXIMO_POR_GRUPO
    ) {
      return { ok: false, erro: "arquivo-invalido" };
    }
    if (!BANNERS_DO_WUWA.includes(banner)) {
      ignoradosPorBanner += 1;
      continue;
    }

    desejos.push({
      bannerType: banner,
      itemId: idDoItem,
      name: nome,
      // Armas têm id de 8 dígitos (21010013...); Ressonantes, de 4 (1108...)
      itemType: Number(idDoItem) >= 10_000_000 ? "Weapon" : "Character",
      rarity: raridade,
      pulledAt: horario,
      segundos: Math.floor(horario.getTime() / 1000),
      grupo,
    });
  }

  if (desejos.length === 0 && ignoradosPorBanner === 0) {
    return { ok: false, erro: "arquivo-invalido" };
  }
  return { ok: true, uid, desejos, ignoradosPorBanner };
}

// Monta os desejos com o MESMO id que a importação direta usa (veja idDoDesejo):
// a posição é contada a partir do desejo mais novo do mesmo segundo e banner.
// "invertido" vale se o group do arquivo estiver na ordem contrária à suposta.
export function montarDesejos(
  desejos: DesejoDoTracker[],
  invertido: boolean,
): PullImportado[] {
  const baldes = new Map<string, DesejoDoTracker[]>();
  for (const desejo of desejos) {
    const chave = `${desejo.bannerType}:${desejo.segundos}`;
    const balde = baldes.get(chave);
    if (balde) balde.push(desejo);
    else baldes.set(chave, [desejo]);
  }

  const pulls: PullImportado[] = [];
  for (const balde of baldes.values()) {
    // Do mais antigo para o mais novo (group 1 = o primeiro desejo feito)
    balde.sort((a, b) => a.grupo - b.grupo);
    balde.forEach((desejo, ordem) => {
      const posicaoDoMaisNovo = invertido ? ordem : balde.length - 1 - ordem;
      pulls.push({
        recordId: idDoDesejo(
          desejo.segundos,
          Number(desejo.bannerType),
          posicaoDoMaisNovo,
        ),
        bannerType: desejo.bannerType,
        bannerId: null,
        itemId: desejo.itemId,
        name: desejo.name,
        itemType: desejo.itemType,
        rarity: desejo.rarity,
        pulledAt: desejo.pulledAt,
      });
    });
  }
  return pulls;
}
