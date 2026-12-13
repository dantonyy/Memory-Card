export const CANAIS = ["link", "whatsapp", "x", "app"] as const;
export type Canal = (typeof CANAIS)[number];

// Código aleatório deste navegador, só para não contar a mesma visita duas vezes.
// Não identifica a pessoa.
export function codigoDoNavegador() {
  const novo = () =>
    Array.from({ length: 3 }, () => Math.random().toString(36).slice(2)).join("");
  try {
    let codigo = window.localStorage.getItem("gm-navegador");
    if (!codigo) {
      codigo = novo();
      window.localStorage.setItem("gm-navegador", codigo);
    }
    return codigo;
  } catch {
    return novo();
  }
}
