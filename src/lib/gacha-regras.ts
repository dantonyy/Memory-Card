// Regras do Genshin Impact usadas nos cálculos. Os limites de pity e as chances
// ficam aqui; a lista de itens do banner padrão fica no banco (tabela gacha_items),
// porque muda com as versões do jogo.

export type TipoDeBanner =
  | "iniciante"
  | "padrao"
  | "personagem"
  | "arma"
  | "cronicas";

export type RegrasDoBanner = {
  tipo: TipoDeBanner;
  // O desejo de número N é um 5★ garantido (null = sem regra definida aqui)
  pityMaximoCinco: number | null;
  // A cada N desejos sem 4★ ou mais, o 4★ é garantido
  pityMaximoQuatro: number;
  // Chance de o 5★ ser o destaque quando NÃO há garantia (0 a 1);
  // null = o banner não tem 50/50 (padrão, iniciante, crônicas)
  chanceDoDestaque: number | null;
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
): boolean | null {
  if (!nome) return null;
  const tipoDoItem =
    tipoDoBanner === "personagem"
      ? "Character"
      : tipoDoBanner === "arma"
        ? "Weapon"
        : null;
  if (tipoDoItem === null) return null;

  const desde = pool.get(`${tipoDoItem}:${chaveDoNome(nome)}`);
  if (desde === undefined) return false;
  return quando >= desde;
}
