// Regras de pity do Genshin Impact, do Honkai: Star Rail, do Zenless Zone Zero e do Wuthering Waves usadas nos cálculos. Os
// limites de pity e as chances ficam aqui; a lista de itens do banner padrão fica no banco (tabela gacha_items),
// porque muda com as versões do jogo.

export type TipoDeBanner =
  | "iniciante"
  | "padrao"
  | "personagem"
  | "arma"
  | "cronicas"
  | "bangboo";

export type RegrasDoBanner = {
  tipo: TipoDeBanner;
  // O desejo de número N é um 5★ garantido (null = sem regra definida aqui)
  pityMaximoCinco: number | null;
  // A cada N desejos sem 4★ ou mais, o 4★ é garantido
  pityMaximoQuatro: number;
  // Chance de o 5★ ser o destaque quando NÃO há garantia (0 a 1);
  // null = o banner não tem 50/50 (padrão, iniciante, crônicas)
  chanceDoDestaque: number | null;
  // Banner de colaboração: pity separado dos banners comuns
  colaboracao?: boolean;
};

// Chave = tipo de banner no UIGF (o 400 já foi juntado ao 301)
export const REGRAS_GENSHIN: Record<string, RegrasDoBanner> = {
  "100": {
    tipo: "iniciante",
    pityMaximoCinco: null,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  "200": {
    tipo: "padrao",
    pityMaximoCinco: 90,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  "301": {
    tipo: "personagem",
    pityMaximoCinco: 90,
    pityMaximoQuatro: 10,
    chanceDoDestaque: 0.5,
  },
  "302": {
    tipo: "arma",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: 0.75,
  },
  "500": {
    tipo: "cronicas",
    pityMaximoCinco: 90,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
};

// Jogos que têm histórico importado e estatísticas
export type JogoComHistorico = "GENSHIN" | "HSR" | "ZZZ" | "WUWA";

// Honkai: Star Rail. Chave = gacha_type do jogo. Diferenças para o Genshin:
// o banner de cone de luz (12) tem pity de 80 e chance de 75% de vir o destaque,
// o iniciante (2) é garantido em 50 e não existe "Capturing Radiance".
// Os de colaboração (21 e 22) repetem as regras do 11 e do 12, com pity próprio.
export const REGRAS_HSR: Record<string, RegrasDoBanner> = {
  "1": {
    tipo: "padrao",
    pityMaximoCinco: 90,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  "2": {
    tipo: "iniciante",
    pityMaximoCinco: 50,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  "11": {
    tipo: "personagem",
    pityMaximoCinco: 90,
    pityMaximoQuatro: 10,
    chanceDoDestaque: 0.5,
  },
  "12": {
    tipo: "arma",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: 0.75,
  },
  "21": {
    tipo: "personagem",
    pityMaximoCinco: 90,
    pityMaximoQuatro: 10,
    chanceDoDestaque: 0.5,
    colaboracao: true,
  },
  "22": {
    tipo: "arma",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: 0.75,
    colaboracao: true,
  },
};

// Zenless Zone Zero (Signal Search). Chave = gacha_type do jogo. Os ranks S, A e B
// ficam gravados como 5, 4 e 3 estrelas. O rank A é garantido a cada 10 sinais
// (o mesmo papel do 4★ dos outros jogos). O pity de cada canal é separado.
// Fonte: página de gacha do Prydwen (conferida em dez/2026).
export const REGRAS_ZZZ: Record<string, RegrasDoBanner> = {
  // Canal padrão (Stable Channel): 6 agentes e 6 W-Engines de rank S, sem 50/50
  "1": {
    tipo: "padrao",
    pityMaximoCinco: 90,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  // Canal exclusivo (agentes): 50/50, e perdeu = o próximo rank S é o destaque
  "2": {
    tipo: "personagem",
    pityMaximoCinco: 90,
    pityMaximoQuatro: 10,
    chanceDoDestaque: 0.5,
  },
  // Canal de W-Engine: pity 80 e 75% de chance do destaque
  "3": {
    tipo: "arma",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: 0.75,
  },
  // Canal de Bangboo: pity 80 e sem 50/50 (a pessoa escolhe o alvo)
  "5": {
    tipo: "bangboo",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
};

// Wuthering Waves (Convene). Chave = cardPoolType da API da Kuro Games.
// - 1 Convocação de Ressonante em destaque: 5★ garantido no 80, 50% de ser o destaque;
//   perdeu o 50/50, o próximo 5★ é o destaque. O pity passa de um banner de destaque
//   para o seguinte (o jogo junta todos neste tipo).
// - 2 Convocação de arma em destaque: 5★ garantido no 80 e o 5★ é SEMPRE o destaque
//   (por isso não há 50/50).
// - 3 e 4 Convocações padrão (Ressonante e arma): garantido no 80, sem destaque.
// - 5 iniciante (garantido no 50) e 6 escolha do iniciante (80).
// - 7 convocação especial: ainda sem regras conferidas, então sem pity máximo.
// Em todos há um 4★ (ou mais) garantido a cada 10. O pity de cada tipo é separado.
export const REGRAS_WUWA: Record<string, RegrasDoBanner> = {
  "1": {
    tipo: "personagem",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: 0.5,
  },
  "2": {
    tipo: "arma",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  "3": {
    tipo: "padrao",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  "4": {
    tipo: "padrao",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  "5": {
    tipo: "iniciante",
    pityMaximoCinco: 50,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  "6": {
    tipo: "iniciante",
    pityMaximoCinco: 80,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
  "7": {
    tipo: "iniciante",
    pityMaximoCinco: null,
    pityMaximoQuatro: 10,
    chanceDoDestaque: null,
  },
};

export const REGRAS_POR_JOGO: Record<
  JogoComHistorico,
  Record<string, RegrasDoBanner>
> = {
  GENSHIN: REGRAS_GENSHIN,
  HSR: REGRAS_HSR,
  ZZZ: REGRAS_ZZZ,
  WUWA: REGRAS_WUWA,
};

// FONTE ÚNICA da lista de jogos com histórico de desejos. Ela vem das chaves de
// REGRAS_POR_JOGO, que o TypeScript obriga a ter TODOS os jogos de JogoComHistorico.
// Assim, ao incluir um jogo novo no tipo acima, o código só compila depois de cadastrar
// as regras dele, e a lista (total de desejos, sorte geral, destaques, conquistas e aba
// Estatísticas) passa a incluí-lo sozinha. Não escreva essa lista à mão em outro lugar.
export const JOGOS_COM_HISTORICO = Object.keys(
  REGRAS_POR_JOGO,
) as JogoComHistorico[];

// Valida um texto que veio do navegador (ou do banco)
export function lerJogoComHistorico(valor: unknown): JogoComHistorico | null {
  return JOGOS_COM_HISTORICO.find((jogo) => jogo === valor) ?? null;
}

// Como o jogo chama o item do banner "de arma" (itemType gravado nos pulls)
export const TIPO_DO_ITEM_DA_ARMA: Record<JogoComHistorico, string> = {
  GENSHIN: "Weapon",
  HSR: "Light Cone",
  ZZZ: "Weapon",
  WUWA: "Weapon",
};

// Ordem em que os banners aparecem nas telas
export const ORDEM_DOS_BANNERS: Record<JogoComHistorico, string[]> = {
  GENSHIN: ["301", "302", "200", "500", "100"],
  HSR: ["11", "12", "21", "22", "1", "2"],
  ZZZ: ["2", "3", "1", "5"],
  WUWA: ["1", "2", "3", "4", "5", "6", "7"],
};

// Capturing Radiance (versão 5.0, 28/08/2024): nos banners de personagem, a chance
// real de o 5★ ser o destaque sobe de 50% para cerca de 55% (valor oficial).
// O jogo não diz quando o mecanismo agiu, então no histórico não dá para separar
// uma vitória "de radiância" de uma vitória normal: a tela mostra como estimativa.
export const RADIANCE_DESDE = new Date("2024-08-28T00:00:00Z");
export const CHANCE_COM_RADIANCE = 0.55;

// Compara nomes ignorando maiúsculas, acentos, espaços e pontuação.
// É a mesma regra usada para gravar a coluna nameKey do catálogo (gacha_items).
export function chaveDoNome(nome: string): string {
  return nome
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

// "Celestial Invitation" do Honkai: cada jogador escolhe 7 personagens que podem
// vir quando perde o 50/50, e alguns limitados entraram nessa lista (chave = nome,
// valor = desde quando). Como o histórico não diz qual era o destaque do banner,
// um 5★ desses, sem garantia, pode ter sido vitória ou derrota: não classificamos.
export const ESCOLHIVEIS_NA_DERROTA: Record<
  JogoComHistorico,
  ReadonlyMap<string, Date>
> = {
  GENSHIN: new Map(),
  ZZZ: new Map(),
  WUWA: new Map(),
  HSR: new Map([
    // Versão 3.2
    ["seele", new Date("2025-04-08T00:00:00Z")],
    ["blade", new Date("2025-04-08T00:00:00Z")],
    ["fuxuan", new Date("2025-04-08T00:00:00Z")],
    // Versão 4.2
    ["yunli", new Date("2026-04-21T00:00:00Z")],
    ["argenti", new Date("2026-04-21T00:00:00Z")],
    ["silverwolf", new Date("2026-04-21T00:00:00Z")],
  ]),
};

// Itens padrão que não vêm do catálogo do banco (o Wuthering Waves ainda não tem fonte
// de catálogo). Os cinco Ressonantes 5★ permanentes do banner padrão desde o lançamento
// global (22/05/2024). CONFERIR a lista quando entrarem novos Ressonantes padrão.
// A chave do nome é a mesma de chaveDoNome(): minúsculas, sem acento nem pontuação.
export const ITENS_PADRAO_FIXOS: Partial<
  Record<JogoComHistorico, ItemPadrao[]>
> = {
  WUWA: ["verina", "encore", "calcharo", "lingyang", "jianxin"].map(
    (nameKey) => ({
      nameKey,
      itemType: "Character",
      standardSince: new Date("2024-05-22T00:00:00Z"),
    }),
  ),
};

// Um item do banner padrão, como vem do catálogo no banco
export type ItemPadrao = {
  nameKey: string;
  // "Character" ou "Weapon"
  itemType: string;
  // A partir de quando o item está no banner padrão
  standardSince: Date;
};

// Índice "tipo:chave" -> data de entrada no banner padrão
export type PoolPadrao = Map<string, Date>;

export function montarPoolPadrao(itens: ItemPadrao[]): PoolPadrao {
  return new Map(
    itens.map((item) => [
      `${item.itemType}:${item.nameKey}`,
      item.standardSince,
    ]),
  );
}

// true = item padrão (perder o 50/50), false = destaque, null = não dá para saber.
// Antes da data de entrada, o item era limitado (um destaque de verdade).
export function ehItemPadrao(
  tipoDoBanner: TipoDeBanner,
  nome: string | null,
  quando: Date,
  pool: PoolPadrao,
  // "Weapon" no Genshin, "Light Cone" no HSR
  tipoDaArma = "Weapon",
  // Limitados que também podem vir numa derrota (só personagens)
  escolhiveis?: ReadonlyMap<string, Date>,
): boolean | null {
  if (!nome) return null;
  // Catálogo vazio (jogo ainda sem lista de itens padrão): não dá para saber
  if (pool.size === 0) return null;
  const tipoDoItem =
    tipoDoBanner === "personagem"
      ? "Character"
      : tipoDoBanner === "arma"
        ? tipoDaArma
        : null;
  if (tipoDoItem === null) return null;

  const chave = chaveDoNome(nome);
  const desde = pool.get(`${tipoDoItem}:${chave}`);
  if (desde !== undefined) return quando >= desde;

  const escolhivelDesde =
    tipoDoItem === "Character" ? escolhiveis?.get(chave) : undefined;
  if (escolhivelDesde !== undefined && quando >= escolhivelDesde) return null;
  return false;
}
