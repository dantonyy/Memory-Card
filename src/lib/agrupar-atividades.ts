// Junta mudanças seguidas do mesmo jogo pela mesma pessoa: mostra a última e
// guarda as anteriores para expandir.
const INTERVALO_MS = 60 * 60 * 1000;

export function agruparAtividades<
  T extends { actorId: string; gameId: number | null; createdAt: Date },
>(atividades: T[]) {
  const grupos: { principal: T; anteriores: T[] }[] = [];
  const abertos = new Map<string, { principal: T; anteriores: T[] }>();

  // A lista chega da mais nova para a mais velha
  for (const atividade of atividades) {
    const chave = atividade.gameId
      ? `${atividade.actorId}:${atividade.gameId}`
      : null;
    const grupo = chave ? abertos.get(chave) : undefined;
    const maisVelha = grupo && (grupo.anteriores.at(-1) ?? grupo.principal);

    if (
      grupo &&
      maisVelha &&
      maisVelha.createdAt.getTime() - atividade.createdAt.getTime() <=
        INTERVALO_MS
    ) {
      grupo.anteriores.push(atividade);
    } else {
      const novo = { principal: atividade, anteriores: [] as T[] };
      grupos.push(novo);
      if (chave) abertos.set(chave, novo);
    }
  }

  return grupos;
}
