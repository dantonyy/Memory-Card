import {
  NORMALIZADORES,
  uidValido,
  type JogoEnka,
  type PerfilGacha,
} from "./gacha";

// Consulta ao Enka.Network (dados públicos da vitrine do jogo, por UID).
// O Enka pede um User-Agent próprio; limita as consultas por UID e não quer
// varredura em massa: só consultamos a pedido da pessoa, com intervalo mínimo.
const USER_AGENT =
  "MemoryCard/0.1 (projeto pessoal; github.com/dantonyy/Memory-Card)";

const CAMINHOS: Record<JogoEnka, string> = {
  GENSHIN: "uid",
  HSR: "hsr/uid",
  ZZZ: "zzz/uid",
};

export type ErroDoEnka =
  | "uid-invalido" // formato do UID errado (nem chega a consultar)
  | "uid-nao-existe" // o jogo não conhece esse UID
  | "manutencao" // jogo em manutenção ou acabou de atualizar
  | "limite" // limite de consultas (do Enka ou do jogo)
  | "indisponivel" // Enka fora do ar, demorou demais ou erro de rede
  | "resposta-invalida"; // respondeu, mas não no formato esperado

export type ResultadoDoEnka =
  | { ok: true; perfil: PerfilGacha }
  | { ok: false; erro: ErroDoEnka };

export async function consultarEnka(
  jogo: JogoEnka,
  uid: string,
): Promise<ResultadoDoEnka> {
  if (!uidValido(uid)) return { ok: false, erro: "uid-invalido" };

  let resposta: Response;
  try {
    resposta = await fetch(
      `https://enka.network/api/${CAMINHOS[jogo]}/${uid}?info`,
      {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      },
    );
  } catch {
    return { ok: false, erro: "indisponivel" };
  }

  if (!resposta.ok) {
    if (resposta.status === 400 || resposta.status === 404) {
      return { ok: false, erro: "uid-nao-existe" };
    }
    if (resposta.status === 424) return { ok: false, erro: "manutencao" };
    if (resposta.status === 429) return { ok: false, erro: "limite" };
    return { ok: false, erro: "indisponivel" };
  }

  let dados: unknown;
  try {
    dados = await resposta.json();
  } catch {
    return { ok: false, erro: "resposta-invalida" };
  }

  const perfil = NORMALIZADORES[jogo](dados);
  if (!perfil) return { ok: false, erro: "resposta-invalida" };

  return { ok: true, perfil };
}
