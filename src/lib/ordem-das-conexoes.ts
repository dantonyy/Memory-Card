// Ordem escolhida pela pessoa para as conexões da lateral do perfil.
// Sem acesso ao banco: só validação e ordenação.

export const MAXIMO_DE_CONEXOES = 30;

// Chaves aceitas: "discord", "steam" ou "gacha-<id da conta>"
export function chaveDeConexaoValida(chave: unknown): chave is string {
  return (
    typeof chave === "string" && /^(discord|steam|gacha-\d{1,9})$/.test(chave)
  );
}

// Põe primeiro as conexões que estão na lista (na ordem dela). As que não estão
// (conexão nova) ficam no fim, na ordem em que vieram.
export function ordenarPelaLista<T extends { chave: string }>(
  itens: T[],
  ordem: string[],
): T[] {
  const posicao = new Map(ordem.map((chave, indice) => [chave, indice]));
  return [...itens].sort(
    (a, b) =>
      (posicao.get(a.chave) ?? ordem.length) -
      (posicao.get(b.chave) ?? ordem.length),
  );
}
