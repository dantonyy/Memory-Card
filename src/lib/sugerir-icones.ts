// Sugere ícones enquanto a pessoa digita: olha as últimas 1 a 3 palavras antes do cursor
// e acha ícones cujo nome começa com elas (ou, a partir de 3 letras, tem uma palavra que começa).
const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

export function sugerirIcones<T extends { name: string }>(
  antes: string,
  icones: T[],
  limite = 6,
): T[] {
  if (icones.length === 0 || antes === "" || /\s$/.test(antes)) return [];

  const palavras = antes.split(/\s+/).filter(Boolean);
  for (let n = Math.min(3, palavras.length); n >= 1; n--) {
    const trecho = palavras.slice(-n).join(" ");
    if (trecho.length < 2 || trecho.includes("@") || trecho.includes("[[")) {
      continue;
    }
    const alvo = normalizar(trecho);
    const achados = icones.filter((icone) => {
      const nome = normalizar(icone.name);
      if (nome.startsWith(alvo)) return true;
      return alvo.length >= 3 && nome.split(/\s+/).some((p) => p.startsWith(alvo));
    });
    if (achados.length > 0) return achados.slice(0, limite);
  }
  return [];
}
