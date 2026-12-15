// Tipos de jogo do IGDB (campo game_type) que entram no catálogo:
// 0 = jogo principal, 4 = expansão independente, 8 = remake,
// 9 = remaster, 10 = edição expandida
export const TIPOS_DE_JOGO = [0, 4, 8, 9, 10];

// Jogos com menos avaliações que isso entram sob demanda, quando alguém buscar por eles
export const MIN_AVALIACOES = 1;

// Jogo que ainda não saiu não tem avaliação. Para ele vale a expectativa
// (campo "hypes": quantas pessoas acompanham o jogo no IGDB antes do lançamento)
export const MIN_EXPECTATIVA = 5;

export const FILTRO_RELEVANTES = `game_type = (${TIPOS_DE_JOGO.join(", ")}) & (total_rating_count >= ${MIN_AVALIACOES} | hypes >= ${MIN_EXPECTATIVA})`;
