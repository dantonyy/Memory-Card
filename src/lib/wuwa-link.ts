// Leitura segura do link do histórico de Convocações do Wuthering Waves (servidor global).
// O link é uma página da Kuro Games que o jogo grava no registro (Client.log). O servidor
// NUNCA acessa esse link: só confere o endereço e extrai os parâmetros; depois chama um
// endereço fixo da API (veja wuwa-historico.ts).
//
// O record_id funciona como chave temporária (só lê o histórico), mas é tratado como
// segredo: nunca é gravado nem registrado em log.

export type ParametrosDoWuwa = {
  // UID da conta no jogo (player_id)
  playerId: string;
  // Identificador do servidor (svr_id)
  serverId: string;
  // Chave temporária do link (record_id)
  recordId: string;
  // Banner do link (gacha_id); a API pede o campo junto com a consulta
  cardPoolId: string;
};

const TAMANHO_MAXIMO_DO_LINK = 4096;

// Só a página oficial do histórico (a versão "oversea" é a do servidor global)
const HOST_PERMITIDO = /^aki-gm-resources(-oversea)?\.aki-game\.(net|com)$/;

export function lerLinkDoWuwa(link: unknown): ParametrosDoWuwa | null {
  if (typeof link !== "string" || link.length > TAMANHO_MAXIMO_DO_LINK) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !HOST_PERMITIDO.test(url.hostname)) {
    return null;
  }
  if (url.pathname !== "/aki/gacha/index.html") return null;

  // Os parâmetros ficam depois do "#/record?" (dentro do hash, não na consulta)
  const hash = url.hash;
  const posicao = hash.indexOf("?");
  if (!hash.startsWith("#/record") || posicao === -1) return null;

  const campos = new Map<string, string>();
  for (const par of hash.slice(posicao + 1).split("&")) {
    const igual = par.indexOf("=");
    if (igual > 0) campos.set(par.slice(0, igual), par.slice(igual + 1));
  }

  const playerId = campos.get("player_id");
  const serverId = campos.get("svr_id");
  const recordId = campos.get("record_id");
  const cardPoolId = campos.get("gacha_id");

  // Cada valor tem formato conhecido; qualquer coisa fora disso é recusada
  if (!playerId || !/^\d{6,12}$/.test(playerId)) return null;
  if (!serverId || !/^[A-Za-z0-9_-]{6,64}$/.test(serverId)) return null;
  if (!recordId || !/^[A-Za-z0-9_-]{6,64}$/.test(recordId)) return null;
  if (!cardPoolId || !/^\d{1,12}$/.test(cardPoolId)) return null;
  // Só o servidor global
  if (campos.get("svr_area") !== "global") return null;

  return { playerId, serverId, recordId, cardPoolId };
}
