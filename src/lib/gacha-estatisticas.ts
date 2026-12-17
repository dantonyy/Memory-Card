// Cálculos de estatísticas do histórico de desejos (Genshin Impact e Honkai: Star Rail).
// Funções puras: recebem os pulls e a lista de itens padrão e devolvem números
// (não acessam o banco; o catálogo é lido em gacha-catalogo.ts).

import {
  CHANCE_COM_RADIANCE,
  ESCOLHIVEIS_NA_DERROTA,
  RADIANCE_DESDE,
  REGRAS_POR_JOGO,
  ORDEM_DOS_BANNERS,
  TIPO_DO_ITEM_DA_ARMA,
  chaveDoNome,
  ehItemPadrao,
  montarPoolPadrao,
  type ItemPadrao,
  type JogoComHistorico,
  type PoolPadrao,
  type TipoDeBanner,
} from "./gacha-regras";

export type PullParaEstatistica = {
  recordId: bigint;
  bannerType: string;
  itemId: string;
  name: string | null;
  itemType: string | null;
  // Estrelas: 3, 4 ou 5
  rarity: number;
  pulledAt: Date;
  // Id do banner específico (gacha_id do Honkai); o Genshin não informa
  bannerId?: string | null;
};

export type ResultadoDoCinco =
  | "ganhou" // sem garantia e veio o destaque: ganhou o 50/50
  | "perdeu" // sem garantia e veio um item padrão: perdeu o 50/50
  | "garantido" // havia garantia e veio o destaque
  | "indeterminado" // primeiro 5★ do histórico e era destaque: pode ter sido garantia
  | "sem-disputa"; // banner sem 50/50

export type CincoEstrelas = {
  itemId: string;
  nome: string | null;
  tipoDoItem: string | null;
  // Número do desejo, contado desde o 5★ anterior (o primeiro pode estar incompleto)
  pity: number;
  pulledAt: Date;
  resultado: ResultadoDoCinco;
};

export type ResumoDoBanner = {
  bannerType: string;
  tipo: TipoDeBanner;
  total: number;
  tres: number;
  quatro: number;
  cinco: number;
  // Desejos feitos desde o último 5★ (e desde o último 4★ ou mais)
  pityAtualCinco: number;
  pityAtualQuatro: number;
  pityMaximoCinco: number | null;
  // null = não se aplica ao banner ou ainda não dá para saber
  garantidoAgora: boolean | null;
  // Chance de o PRÓXIMO 5★ ser o destaque (1 se garantido); null = não se aplica
  chanceDoDestaqueAgora: number | null;
  // Média de desejos por 5★ / 4★ (até o último que veio); null = nenhum ainda
  mediaPorCinco: number | null;
  mediaPorQuatro: number | null;
  ganhos5050: number;
  perdidos5050: number;
  garantidos: number;
  indeterminados: number;
  // 5★ em que a regra pode ter errado (ex.: um padrão veio com a garantia ativa)
  inconsistencias: number;
  cincoEstrelas: CincoEstrelas[];
};

export type ItemDaColecao = {
  itemId: string;
  nome: string | null;
  tipoDoItem: string;
  rarity: number;
  // Quantas vezes veio nos desejos
  copias: number;
  // Constelação (personagem) ou refinamento (arma): cópias além da primeira
  extras: number;
};

export type EstatisticasDoGenshin = {
  total: number;
  porBanner: ResumoDoBanner[];
  colecao: ItemDaColecao[];
  // Últimos 5★ de todos os banners, do mais novo para o mais antigo
  ultimosCinco: (CincoEstrelas & { bannerType: string })[];
};

// Ordem pela data do desejo; o id só desempata (ex.: um desejo de 10). Só o id não
// basta: o dos arquivos sem id é inventado e não segue a mesma escala do id do jogo.
function compararPorOrdem(a: PullParaEstatistica, b: PullParaEstatistica) {
  const diferenca = a.pulledAt.getTime() - b.pulledAt.getTime();
  if (diferenca !== 0) return diferenca;
  return a.recordId < b.recordId ? -1 : a.recordId > b.recordId ? 1 : 0;
}

// Cada banner (gacha_id) tem um único destaque. Um 5★ que não pode vir numa
// derrota só pode ser o destaque, e isso resolve os ambíguos do mesmo banner.
function deduzirDestaques(
  jogo: JogoComHistorico,
  pulls: PullParaEstatistica[],
  pool: PoolPadrao,
): Map<string, string> {
  const nomes = new Map<string, Set<string>>();
  for (const pull of pulls) {
    const tipo = REGRAS_POR_JOGO[jogo][pull.bannerType]?.tipo;
    if (pull.rarity !== 5 || !pull.bannerId || !pull.name || !tipo) continue;
    const padrao = ehItemPadrao(
      tipo,
      pull.name,
      pull.pulledAt,
      pool,
      TIPO_DO_ITEM_DA_ARMA[jogo],
      ESCOLHIVEIS_NA_DERROTA[jogo],
    );
    if (padrao !== false) continue;
    const lista = nomes.get(pull.bannerId) ?? new Set<string>();
    lista.add(chaveDoNome(pull.name));
    nomes.set(pull.bannerId, lista);
  }

  // Com dois nomes no mesmo id (ex.: banner de escolha) não dá para deduzir
  const destaques = new Map<string, string>();
  for (const [bannerId, lista] of nomes) {
    const [unico] = lista;
    if (lista.size === 1 && unico) destaques.set(bannerId, unico);
  }
  return destaques;
}

function resumirBanner(
  jogo: JogoComHistorico,
  bannerType: string,
  pulls: PullParaEstatistica[],
  pool: PoolPadrao,
  destaques: ReadonlyMap<string, string>,
  // bannerId -> itemId em destaque, da tabela gacha_banners
  destaquesDoCatalogo: ReadonlyMap<string, string>,
): ResumoDoBanner {
  const regras = REGRAS_POR_JOGO[jogo][bannerType];
  const tipo: TipoDeBanner = regras?.tipo ?? "padrao";
  const temDisputa = regras?.chanceDoDestaque != null;

  let tres = 0;
  let quatro = 0;
  let cinco = 0;
  let contadorCinco = 0;
  let contadorQuatro = 0;
  let indiceDoUltimoCinco = -1;
  let indiceDoUltimoQuatro = -1;
  // null = desconhecido (nenhum 5★ ainda, ou nome ausente)
  let garantido: boolean | null = null;
  let ganhos5050 = 0;
  let perdidos5050 = 0;
  let garantidos = 0;
  let indeterminados = 0;
  let inconsistencias = 0;
  const cincoEstrelas: CincoEstrelas[] = [];

  pulls.forEach((pull, indice) => {
    contadorCinco++;
    contadorQuatro++;

    if (pull.rarity === 3) tres++;

    if (pull.rarity === 4) {
      quatro++;
      indiceDoUltimoQuatro = indice;
      contadorQuatro = 0;
    }

    if (pull.rarity === 5) {
      cinco++;
      indiceDoUltimoCinco = indice;
      let resultado: ResultadoDoCinco = "sem-disputa";

      if (temDisputa) {
        let padrao = ehItemPadrao(
          tipo,
          pull.name,
          pull.pulledAt,
          pool,
          TIPO_DO_ITEM_DA_ARMA[jogo],
          ESCOLHIVEIS_NA_DERROTA[jogo],
        );
        // Ambíguo, mas já sabemos o destaque deste banner
        const destaque = pull.bannerId ? destaques.get(pull.bannerId) : undefined;
        if (padrao === null && destaque && pull.name) {
          padrao = chaveDoNome(pull.name) !== destaque;
        }
        // Banner cadastrado manda em tudo: não é o destaque dele = derrota.
        // Ids "nome_..." (arquivos sem id) ficam com a regra acima.
        const idDoDestaque = pull.bannerId
          ? destaquesDoCatalogo.get(pull.bannerId)
          : undefined;
        if (idDoDestaque && /^\d+$/.test(pull.itemId)) {
          padrao = pull.itemId !== idDoDestaque;
        }
        if (padrao === null && garantido === true) {
          // Com garantia só pode ser o destaque, mesmo que o item seja ambíguo
          resultado = "garantido";
          garantidos++;
          garantido = false;
        } else if (padrao === null) {
          resultado = "indeterminado";
          indeterminados++;
          garantido = null;
        } else if (padrao) {
          // Um item padrão só vem quando NÃO havia garantia
          if (garantido === true) inconsistencias++;
          resultado = "perdeu";
          perdidos5050++;
          garantido = true;
        } else if (garantido === true) {
          resultado = "garantido";
          garantidos++;
          garantido = false;
        } else if (garantido === false) {
          resultado = "ganhou";
          ganhos5050++;
        } else {
          // Primeiro 5★ conhecido e era destaque: pode ter sido 50/50 ou garantia
          resultado = "indeterminado";
          indeterminados++;
          garantido = false;
        }
      }

      cincoEstrelas.push({
        itemId: pull.itemId,
        nome: pull.name,
        tipoDoItem: pull.itemType,
        pity: contadorCinco,
        pulledAt: pull.pulledAt,
        resultado,
      });
      contadorCinco = 0;
      // O 5★ também zera o contador do 4★
      indiceDoUltimoQuatro = indice;
      contadorQuatro = 0;
    }
  });

  const ultimo = pulls[pulls.length - 1];
  let chanceDoDestaqueAgora: number | null = null;
  if (temDisputa) {
    if (garantido === true) {
      chanceDoDestaqueAgora = 1;
    } else if (garantido === false) {
      // Capturing Radiance existe só no Genshin
      const comRadiance =
        jogo === "GENSHIN" &&
        tipo === "personagem" &&
        (!ultimo || ultimo.pulledAt >= RADIANCE_DESDE);
      chanceDoDestaqueAgora = comRadiance
        ? CHANCE_COM_RADIANCE
        : (regras?.chanceDoDestaque ?? null);
    }
  }

  return {
    bannerType,
    tipo,
    total: pulls.length,
    tres,
    quatro,
    cinco,
    pityAtualCinco: contadorCinco,
    pityAtualQuatro: contadorQuatro,
    pityMaximoCinco: regras?.pityMaximoCinco ?? null,
    garantidoAgora: temDisputa ? garantido : null,
    chanceDoDestaqueAgora,
    mediaPorCinco: cinco > 0 ? (indiceDoUltimoCinco + 1) / cinco : null,
    mediaPorQuatro: quatro > 0 ? (indiceDoUltimoQuatro + 1) / quatro : null,
    ganhos5050,
    perdidos5050,
    garantidos,
    indeterminados,
    inconsistencias,
    cincoEstrelas,
  };
}

export function calcularEstatisticasDoGenshin(
  pulls: PullParaEstatistica[],
  itensPadrao: ItemPadrao[],
): EstatisticasDoGenshin {
  return calcularEstatisticas("GENSHIN", pulls, itensPadrao);
}

export function calcularEstatisticas(
  jogo: JogoComHistorico,
  pulls: PullParaEstatistica[],
  itensPadrao: ItemPadrao[],
  destaquesDoCatalogo: ReadonlyMap<string, string> = new Map(),
): EstatisticasDoGenshin {
  const pool = montarPoolPadrao(itensPadrao);
  const ordenados = [...pulls].sort(compararPorOrdem);

  // Agrupa por tipo de banner (cada um tem o seu próprio pity)
  const porTipo = new Map<string, PullParaEstatistica[]>();
  for (const pull of ordenados) {
    const lista = porTipo.get(pull.bannerType) ?? [];
    lista.push(pull);
    porTipo.set(pull.bannerType, lista);
  }

  const ordemDosBanners = ORDEM_DOS_BANNERS[jogo];
  const tipos = [...porTipo.keys()].sort((a, b) => {
    const ia = ordemDosBanners.indexOf(a);
    const ib = ordemDosBanners.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const destaques = deduzirDestaques(jogo, ordenados, pool);
  const porBanner = tipos.map((tipo) =>
    resumirBanner(
      jogo,
      tipo,
      porTipo.get(tipo) ?? [],
      pool,
      destaques,
      destaquesDoCatalogo,
    ),
  );

  // Coleção: cópias de cada personagem e arma de 4★ e 5★
  const colecaoPorItem = new Map<string, ItemDaColecao>();
  for (const pull of ordenados) {
    if (pull.rarity < 4) continue;
    if (
      pull.itemType !== "Character" &&
      pull.itemType !== TIPO_DO_ITEM_DA_ARMA[jogo]
    ) {
      continue;
    }
    const existente = colecaoPorItem.get(pull.itemId);
    if (existente) {
      existente.copias++;
      existente.extras++;
    } else {
      colecaoPorItem.set(pull.itemId, {
        itemId: pull.itemId,
        nome: pull.name,
        tipoDoItem: pull.itemType,
        rarity: pull.rarity,
        copias: 1,
        extras: 0,
      });
    }
  }
  const colecao = [...colecaoPorItem.values()].sort(
    (a, b) => b.extras - a.extras || b.rarity - a.rarity,
  );

  const ultimosCinco = porBanner
    .flatMap((banner) =>
      banner.cincoEstrelas.map((c) => ({
        ...c,
        bannerType: banner.bannerType,
      })),
    )
    .sort((a, b) => b.pulledAt.getTime() - a.pulledAt.getTime());

  return { total: ordenados.length, porBanner, colecao, ultimosCinco };
}
