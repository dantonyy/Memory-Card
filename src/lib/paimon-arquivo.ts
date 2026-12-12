// Enxuga, no navegador, o JSON de dados locais do paimon.moe. O arquivo traz o
// app inteiro (conquistas, planejador...) e passa do limite de envio; para
// importar só precisamos do UID, do servidor e do item e horário de cada desejo.

// Fica abaixo do limite de 1 MB das Server Actions
export const TAMANHO_MAXIMO_DO_PAIMON = 900_000;

const CHAVE_UTIL = /^(account\d+-)?(wish-counter-.+|wish-uid|server)$/;

// null = não é um JSON do paimon.moe
export function enxugarArquivoPaimon(texto: string): string | null {
  let dados: unknown;
  try {
    dados = JSON.parse(texto.replace(/^﻿/, ""));
  } catch {
    return null;
  }
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return null;

  const util: Record<string, unknown> = {};
  let temDesejos = false;
  for (const [chave, valor] of Object.entries(dados)) {
    if (!CHAVE_UTIL.test(chave)) continue;
    if (!chave.includes("wish-counter-")) {
      util[chave] = valor;
      continue;
    }
    const pulls = (valor as { pulls?: unknown } | null)?.pulls;
    if (!Array.isArray(pulls)) continue;
    temDesejos = true;
    util[chave] = {
      pulls: pulls.map((pull: { id?: unknown; time?: unknown } | null) => ({
        id: pull?.id,
        time: pull?.time,
      })),
    };
  }
  return temDesejos ? JSON.stringify(util) : null;
}
