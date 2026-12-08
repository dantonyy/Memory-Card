// Leitura segura do link do histórico de desejos que o jogo gera (Genshin, servidor
// global). O servidor NUNCA acessa esse link: só confere o endereço e extrai os
// parâmetros; depois chama um endereço fixo da HoYoverse (veja hoyo-historico.ts).
//
// A chave (authkey) é temporária (24 h) e só lê o histórico, mas é tratada como
// segredo: nunca é gravada nem registrada em log.

export type ParametrosDoHistorico = {
  // Como veio no link (já codificada para URL)
  authkey: string;
  authkeyVer: string;
  signType: string;
  authAppid: string;
  // Ex.: os_usa, os_euro, os_asia, os_cht
  region: string;
  gameBiz: string;
};

const TAMANHO_MAXIMO_DO_LINK = 8192;

// O link é uma página da HoYoverse; o endereço só é conferido, nunca acessado
const HOST_PERMITIDO = /(^|\.)(hoyoverse|mihoyo)\.com$/;

export function lerLinkDoHistorico(
  link: unknown,
): ParametrosDoHistorico | null {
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

  // Lê a consulta "crua", sem decodificar: a chave é base64 e tem "+", "/" e "="
  const campos = new Map<string, string>();
  for (const par of url.search.replace(/^\?/, "").split("&")) {
    const posicao = par.indexOf("=");
    if (posicao > 0) campos.set(par.slice(0, posicao), par.slice(posicao + 1));
  }

  const authkey = campos.get("authkey");
  const authkeyVer = campos.get("authkey_ver");
  const signType = campos.get("sign_type") ?? "2";
  const authAppid = campos.get("auth_appid") ?? "webview_gacha";
  const region = campos.get("region");
  const gameBiz = campos.get("game_biz");

  // Cada valor tem formato conhecido; qualquer coisa fora disso é recusada
  if (!authkey || !/^[A-Za-z0-9%+/=_-]{100,4000}$/.test(authkey)) return null;
  if (!authkeyVer || !/^\d{1,3}$/.test(authkeyVer)) return null;
  if (!/^\d{1,3}$/.test(signType)) return null;
  if (!/^[a-z_]{3,30}$/.test(authAppid)) return null;
  if (!region || !/^os_[a-z]{2,8}$/.test(region)) return null;
  // Por enquanto só o Genshin do servidor global
  if (gameBiz !== "hk4e_global") return null;

  return {
    // Um "+" cru viraria espaço no servidor; codificado, chega certo
    authkey: authkey.replace(/\+/g, "%2B"),
    authkeyVer,
    signType,
    authAppid,
    region,
    gameBiz,
  };
}
