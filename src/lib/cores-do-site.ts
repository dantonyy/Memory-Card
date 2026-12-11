// Cores de destaque do site que a pessoa pode escolher.
// A lista é fixa: para trocar ou incluir uma cor, mexa aqui e em globals.css
// ([data-cor="..."]). "violeta" é a cor padrão (não tem regra própria no CSS).
export const CORES_DO_SITE = [
  "violeta",
  "ciano",
  "verde",
  "rosa",
  "laranja",
] as const;

export type CorDoSite = (typeof CORES_DO_SITE)[number];

// Cor de amostra mostrada no seletor (a do modo escuro de cada opção)
export const AMOSTRA_DA_COR: Record<CorDoSite, string> = {
  violeta: "#8466ff",
  ciano: "#06b6d4",
  verde: "#10b981",
  rosa: "#ec4899",
  laranja: "#f97316",
};

// Aceita qualquer texto (vindo da conta ou do navegador) e devolve uma cor válida ou null
export function lerCorDoSite(valor: unknown): CorDoSite | null {
  return CORES_DO_SITE.find((cor) => cor === valor) ?? null;
}

// Aplica a cor na página e guarda no navegador. violeta (padrão) = sem atributo.
export function aplicarCorDoSite(cor: CorDoSite | null) {
  if (cor === null || cor === "violeta") {
    delete document.documentElement.dataset.cor;
  } else {
    document.documentElement.dataset.cor = cor;
  }
  try {
    if (cor === null) localStorage.removeItem("cor");
    else localStorage.setItem("cor", cor);
  } catch {
    // navegador bloqueou o armazenamento: a cor vale só até recarregar
  }
}
