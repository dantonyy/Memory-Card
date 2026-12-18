// Temas de cor que a pessoa pode escolher (cada um tem modo claro e escuro).
// A lista é fixa: para trocar ou incluir um tema, mexa aqui e em globals.css
// ([data-cor="..."]). "aurora" é o padrão da marca (não tem atributo no CSS).
export const CORES_DO_SITE = ["aurora", "fogueira", "violeta", "arcade"] as const;

export type CorDoSite = (typeof CORES_DO_SITE)[number];

// Cor de amostra mostrada no seletor (a do modo escuro de cada opção)
export const AMOSTRA_DA_COR: Record<CorDoSite, string> = {
  aurora: "#8b5cf6",
  fogueira: "#ff8a5c",
  violeta: "#9d85ff",
  arcade: "#4fd8c4",
};

// Aceita qualquer texto (vindo da conta ou do navegador) e devolve uma cor válida ou null
export function lerCorDoSite(valor: unknown): CorDoSite | null {
  return CORES_DO_SITE.find((cor) => cor === valor) ?? null;
}

// Aplica a cor na página e guarda no navegador. aurora (padrão) = sem atributo.
export function aplicarCorDoSite(cor: CorDoSite | null) {
  if (cor === null || cor === "aurora") {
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
