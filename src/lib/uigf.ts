// Leitura e validação de arquivos UIGF v4 (histórico de pulls exportado por
// ferramentas como Starward, Snap Hutao e HoYo.Gacha).
// Sem rede e sem banco: recebe o texto do arquivo e devolve dados validados.
// Tudo que vem do arquivo é tratado como não confiável.

import { uidValido } from "./gacha";

export type JogoUigf = "GENSHIN" | "HSR" | "ZZZ";

export type PullImportado = {
  recordId: bigint;
  bannerType: string;
  bannerId: string | null;
  itemId: string;
  name: string | null;
  itemType: string | null;
  // Estrelas equivalentes: 3, 4 ou 5
  rarity: number;
  pulledAt: Date;
};

export type ContaImportada = {
  game: JogoUigf;
  uid: string;
  // Do mais antigo para o mais novo
  pulls: PullImportado[];
  descartados: {
    // O arquivo não trazia a raridade (campo opcional no formato)
    semRaridade: number;
    // Algum campo fora do formato esperado
    invalidos: number;
    // O mesmo id apareceu mais de uma vez
    repetidos: number;
  };
};

export type ErroDoUigf =
  | "arquivo-grande"
  | "arquivo-invalido"
  | "versao-nao-suportada"
  | "sem-contas";

export type ResultadoUigf =
  | { ok: true; contas: ContaImportada[] }
  | { ok: false; erro: ErroDoUigf };

// Limites para um arquivo malicioso ou errado não travar o servidor
export const TAMANHO_MAXIMO_DO_ARQUIVO = 25 * 1024 * 1024; // caracteres
const MAXIMO_DE_CONTAS = 20;
const MAXIMO_DE_PULLS_POR_CONTA = 100_000;

// Chave do arquivo -> jogo (hk4e_ugc, o modo Miliastra, fica de fora por ora)
const CHAVES_DO_ARQUIVO: Record<string, JogoUigf> = {
  hk4e: "GENSHIN",
  hkrpg: "HSR",
  nap: "ZZZ",
};

// O ZZZ marca a raridade como 2 (B), 3 (A) e 4 (S); somamos 1 para ficar em
// estrelas equivalentes (3, 4 e 5), como nos outros jogos
const AJUSTE_DE_RARIDADE: Record<JogoUigf, number> = {
  GENSHIN: 0,
  HSR: 0,
  ZZZ: 1,
};

// Maior valor que cabe na coluna BigInt do Postgres (sem usar literal "n")
const MAIOR_ID = BigInt("9223372036854775807");

function objeto(valor: unknown): Record<string, unknown> | null {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

// Texto ou número simples (letras, números, "_" e "-") com tamanho limitado
function codigo(valor: unknown, maximo: number): string | null {
  const texto =
    typeof valor === "number" && Number.isFinite(valor) ? String(valor) : valor;
  if (typeof texto !== "string") return null;
  const limpo = texto.trim();
  return /^[\w-]+$/.test(limpo) && limpo.length <= maximo ? limpo : null;
}

// Texto livre (nomes de itens), cortado no tamanho máximo
function rotulo(valor: unknown, maximo: number): string | null {
  if (typeof valor !== "string") return null;
  const limpo = valor.trim().slice(0, maximo);
  return limpo === "" ? null : limpo;
}

// O fuso do servidor, em horas (ex.: 8 para UTC+8, -5 para UTC-5)
function lerDeslocamento(valor: unknown): number | null {
  if (typeof valor !== "number" || !Number.isInteger(valor)) return null;
  if (Math.abs(valor) <= 14) return valor;
  // Alguns programas gravam em minutos (ex.: 480 para UTC+8)
  if (valor % 60 === 0 && Math.abs(valor) <= 14 * 60) return valor / 60;
  return null;
}

// "AAAA-MM-DD HH:MM:SS" no horário do servidor -> instante em UTC
function lerHorario(texto: unknown, deslocamentoEmHoras: number): Date | null {
  if (typeof texto !== "string") return null;
  const partes = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(
    texto,
  );
  if (!partes) return null;

  const [ano, mes, dia, hora, minuto, segundo] = partes.slice(1).map(Number);
  if (hora > 23 || minuto > 59 || segundo > 59) return null;

  const local = Date.UTC(ano, mes - 1, dia, hora, minuto, segundo);
  const conferido = new Date(local);
  // Rejeita datas que o JavaScript "corrigiria" sozinho (ex.: 31 de fevereiro)
  if (
    conferido.getUTCFullYear() !== ano ||
    conferido.getUTCMonth() !== mes - 1 ||
    conferido.getUTCDate() !== dia
  ) {
    return null;
  }

  return new Date(local - deslocamentoEmHoras * 3_600_000);
}

function lerConta(jogo: JogoUigf, bruta: unknown): ContaImportada | null {
  const conta = objeto(bruta);
  if (!conta) return null;

  const uid = codigo(conta.uid, 12);
  const deslocamento = lerDeslocamento(conta.timezone);
  const lista = Array.isArray(conta.list) ? conta.list : null;
  if (!uid || !uidValido(uid) || deslocamento === null || !lista) return null;
  if (lista.length > MAXIMO_DE_PULLS_POR_CONTA) return null;

  const descartados = { semRaridade: 0, invalidos: 0, repetidos: 0 };
  const vistos = new Set<bigint>();
  const pulls: PullImportado[] = [];

  for (const item of lista) {
    const registro = objeto(item);
    if (!registro) {
      descartados.invalidos++;
      continue;
    }

    // O id vem como texto de até 19 dígitos (como número perderia precisão)
    const textoDoId = registro.id;
    if (typeof textoDoId !== "string" || !/^\d{1,19}$/.test(textoDoId)) {
      descartados.invalidos++;
      continue;
    }
    const recordId = BigInt(textoDoId);
    if (recordId > MAIOR_ID) {
      descartados.invalidos++;
      continue;
    }
    if (vistos.has(recordId)) {
      descartados.repetidos++;
      continue;
    }

    // No Genshin o tipo de banner para o pity é o uigf_gacha_type
    // (o banner de personagem 2 vem junto com o 1); nos outros, o gacha_type
    const bannerType = codigo(
      jogo === "GENSHIN" ? registro.uigf_gacha_type : registro.gacha_type,
      10,
    );
    const itemId = codigo(registro.item_id, 64);
    const pulledAt = lerHorario(registro.time, deslocamento);
    if (!bannerType || !itemId || !pulledAt) {
      descartados.invalidos++;
      continue;
    }

    // A raridade é opcional no formato; sem ela não dá para calcular o pity
    const brutaDaRaridade = registro.rank_type;
    if (
      brutaDaRaridade === undefined ||
      brutaDaRaridade === null ||
      brutaDaRaridade === ""
    ) {
      descartados.semRaridade++;
      continue;
    }
    const numero = Number(brutaDaRaridade);
    const rarity = Number.isInteger(numero)
      ? numero + AJUSTE_DE_RARIDADE[jogo]
      : Number.NaN;
    if (!(rarity >= 3 && rarity <= 5)) {
      descartados.invalidos++;
      continue;
    }

    vistos.add(recordId);
    pulls.push({
      recordId,
      bannerType,
      bannerId: codigo(registro.gacha_id, 20),
      itemId,
      name: rotulo(registro.name, 80),
      itemType: rotulo(registro.item_type, 30),
      rarity,
      pulledAt,
    });
  }

  pulls.sort((a, b) =>
    a.recordId < b.recordId ? -1 : a.recordId > b.recordId ? 1 : 0,
  );

  return { game: jogo, uid, pulls, descartados };
}

export function lerUigf(texto: string): ResultadoUigf {
  if (typeof texto !== "string" || texto.length > TAMANHO_MAXIMO_DO_ARQUIVO) {
    return { ok: false, erro: "arquivo-grande" };
  }

  let dados: unknown;
  try {
    // Alguns programas gravam um BOM no começo do arquivo
    dados = JSON.parse(texto.replace(/^\uFEFF/, ""));
  } catch {
    return { ok: false, erro: "arquivo-invalido" };
  }

  const raiz = objeto(dados);
  const info = objeto(raiz?.info);
  if (!raiz || !info || typeof info.version !== "string") {
    return { ok: false, erro: "arquivo-invalido" };
  }
  // Só o formato v4 (arquivos mais antigos precisam ser atualizados na
  // ferramenta que os exportou)
  if (!/^v4\.\d+$/.test(info.version)) {
    return { ok: false, erro: "versao-nao-suportada" };
  }

  const contas: ContaImportada[] = [];
  for (const [chave, jogo] of Object.entries(CHAVES_DO_ARQUIVO)) {
    const lista = raiz[chave];
    if (!Array.isArray(lista)) continue;

    for (const bruta of lista) {
      if (contas.length >= MAXIMO_DE_CONTAS) break;
      const conta = lerConta(jogo, bruta);
      if (conta) contas.push(conta);
    }
  }

  if (contas.length === 0) return { ok: false, erro: "sem-contas" };
  return { ok: true, contas };
}
