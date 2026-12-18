// Regras compartilhadas dos cartões de jogos gacha.
// Sem acesso ao banco nem à rede: só validação e transformação de dados.

export const JOGOS_GACHA = [
  "GENSHIN",
  "HSR",
  "ZZZ",
  "WUWA",
  "ENDFIELD",
  "SILVERPALACE",
] as const;
export type JogoGacha = (typeof JOGOS_GACHA)[number];

// Os que têm dados públicos por UID no Enka.Network
// (os demais, como Wuthering Waves, Arknights: Endfield e Silver Palace, são preenchidos à mão)
export const JOGOS_ENKA = ["GENSHIN", "HSR", "ZZZ"] as const;
export type JogoEnka = (typeof JOGOS_ENKA)[number];

export function ehJogoEnka(jogo: JogoGacha): jogo is JogoEnka {
  return (JOGOS_ENKA as readonly string[]).includes(jogo);
}

// Valida o que vem do navegador: qualquer valor fora da lista vira undefined
export function lerJogoGacha(valor: string): JogoGacha | undefined {
  return JOGOS_GACHA.find((jogo) => jogo === valor);
}

// Tempo mínimo entre duas consultas ao Enka para a mesma conta
export const INTERVALO_MINIMO_MS = 60 * 60 * 1000;

export function uidValido(uid: string) {
  return /^\d{6,12}$/.test(uid);
}

// O que guardamos de cada jogo (só campos simples; cada jogo preenche os seus)
export type DetalhesGacha = {
  worldLevel?: number;
  achievements?: number;
  characters?: number;
  abyss?: { floor: number; chamber: number; stars: number };
  signature?: string;
};

export type PerfilGacha = {
  nickname: string;
  level: number | null;
  region: string | null;
  details: DetalhesGacha;
};

// --- Leitura segura de dados de fora ---------------------------------------

function objeto(valor: unknown): Record<string, unknown> | null {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

// Desce por um caminho de chaves; qualquer falha no meio devolve undefined
function ler(valor: unknown, ...caminho: string[]): unknown {
  let atual = valor;
  for (const chave of caminho) {
    const nivel = objeto(atual);
    if (!nivel) return undefined;
    atual = nivel[chave];
  }
  return atual;
}

function inteiro(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0
    ? Math.trunc(valor)
    : null;
}

function texto(valor: unknown, maximo: number): string | null {
  if (typeof valor !== "string") return null;
  const limpo = valor.trim().slice(0, maximo);
  return limpo === "" ? null : limpo;
}

// Tira os campos que não vieram (nulos), para o JSON ficar só com o que existe
function limpar(campos: Record<string, unknown>): DetalhesGacha {
  return Object.fromEntries(
    Object.entries(campos).filter(([, valor]) => valor != null),
  ) as DetalhesGacha;
}

// --- Um normalizador por jogo ----------------------------------------------
// Cada um devolve null se a resposta não tem nem o apelido (formato inesperado).

export function normalizarGenshin(dados: unknown): PerfilGacha | null {
  const nickname = texto(ler(dados, "playerInfo", "nickname"), 40);
  if (!nickname) return null;

  const andar = inteiro(ler(dados, "playerInfo", "towerFloorIndex"));
  const camara = inteiro(ler(dados, "playerInfo", "towerLevelIndex"));
  const estrelas = inteiro(ler(dados, "playerInfo", "towerStarIndex"));

  return {
    nickname,
    level: inteiro(ler(dados, "playerInfo", "level")),
    region: texto(ler(dados, "region"), 10),
    details: limpar({
      worldLevel: inteiro(ler(dados, "playerInfo", "worldLevel")),
      achievements: inteiro(ler(dados, "playerInfo", "finishAchievementNum")),
      abyss:
        andar !== null && camara !== null && estrelas !== null
          ? { floor: andar, chamber: camara, stars: estrelas }
          : null,
    }),
  };
}

export function normalizarHsr(dados: unknown): PerfilGacha | null {
  const nickname = texto(ler(dados, "detailInfo", "nickname"), 40);
  if (!nickname) return null;

  return {
    nickname,
    level: inteiro(ler(dados, "detailInfo", "level")),
    region: texto(ler(dados, "region"), 10),
    details: limpar({
      worldLevel: inteiro(ler(dados, "detailInfo", "worldLevel")),
      achievements: inteiro(
        ler(dados, "detailInfo", "recordInfo", "achievementCount"),
      ),
      characters: inteiro(
        ler(dados, "detailInfo", "recordInfo", "avatarCount"),
      ),
      signature: texto(ler(dados, "detailInfo", "signature"), 100),
    }),
  };
}

export function normalizarZzz(dados: unknown): PerfilGacha | null {
  const perfil = ["PlayerInfo", "SocialDetail", "ProfileDetail"] as const;
  const nickname = texto(ler(dados, ...perfil, "Nickname"), 40);
  if (!nickname) return null;

  return {
    nickname,
    level: inteiro(ler(dados, ...perfil, "Level")),
    region: texto(ler(dados, "region"), 10),
    details: {},
  };
}

export const NORMALIZADORES: Record<
  JogoEnka,
  (dados: unknown) => PerfilGacha | null
> = {
  GENSHIN: normalizarGenshin,
  HSR: normalizarHsr,
  ZZZ: normalizarZzz,
};
