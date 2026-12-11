// Capa do perfil: o fundo da página inteira do perfil. O banco guarda um texto
// curto em User.capa: "grad:<chave>" (gradiente pronto), "arte:<id>" (arte oficial
// de um jogo, uma imagem larga do IGDB) ou "jogo:<id>" (a capa vertical de um jogo
// da biblioteca, desfocada). Vazio = capa padrão. O texto sempre é validado aqui,
// nunca confiamos no que vem do navegador.

// Endereço de uma imagem do IGDB (artes, prints e capas). Fica aqui, sem banco,
// para o navegador também poder usar.
export function urlDaImagemIgdb(imagemId: string, tamanho: string) {
  return `https://images.igdb.com/igdb/image/upload/${tamanho}/${imagemId}.jpg`;
}

export const GRADIENTES_DA_CAPA = [
  "aurora",
  "por-do-sol",
  "oceano",
  "neon",
  "floresta",
  "noite",
] as const;

export type GradienteDaCapa = (typeof GRADIENTES_DA_CAPA)[number];

// Quem não escolheu nada vê este
export const GRADIENTE_PADRAO: GradienteDaCapa = "aurora";

// CSS de cada gradiente (cores da paleta do app, sem depender do tema claro/escuro)
export const FUNDO_DOS_GRADIENTES: Record<GradienteDaCapa, string> = {
  aurora: "linear-gradient(120deg, #8b5cf6 0%, #6366f1 45%, #22d3ee 100%)",
  "por-do-sol": "linear-gradient(120deg, #f43f5e 0%, #fb923c 50%, #8b5cf6 100%)",
  oceano: "linear-gradient(120deg, #1d4ed8 0%, #0ea5e9 55%, #5eead4 100%)",
  neon: "linear-gradient(120deg, #ec4899 0%, #8b5cf6 50%, #22d3ee 100%)",
  floresta: "linear-gradient(120deg, #166534 0%, #2fd3a0 60%, #22d3ee 100%)",
  noite: "linear-gradient(120deg, #1e1b4b 0%, #4c1d95 55%, #7c3aed 100%)",
};

export type CapaDoPerfil =
  | { tipo: "gradiente"; chave: GradienteDaCapa }
  | { tipo: "arte"; imagemId: string }
  | { tipo: "jogo"; jogoId: number };

export function lerGradienteDaCapa(valor: unknown): GradienteDaCapa | null {
  return GRADIENTES_DA_CAPA.find((chave) => chave === valor) ?? null;
}

// Lê o texto guardado no banco (ou vindo do navegador). Inválido = null.
export function lerCapa(valor: unknown): CapaDoPerfil | null {
  if (typeof valor !== "string") return null;

  if (valor.startsWith("grad:")) {
    const chave = lerGradienteDaCapa(valor.slice(5));
    return chave ? { tipo: "gradiente", chave } : null;
  }

  if (valor.startsWith("arte:")) {
    // Artes ("ar...") e prints ("sc...") do IGDB: letras minúsculas e números
    const imagemId = valor.slice(5);
    return /^(ar|sc)[a-z0-9]{2,30}$/.test(imagemId)
      ? { tipo: "arte", imagemId }
      : null;
  }

  if (valor.startsWith("jogo:")) {
    const texto = valor.slice(5);
    if (!/^\d{1,9}$/.test(texto)) return null;
    const jogoId = Number(texto);
    return jogoId > 0 ? { tipo: "jogo", jogoId } : null;
  }

  return null;
}

// Volta para o texto que vai para o banco
export function textoDaCapa(capa: CapaDoPerfil): string {
  if (capa.tipo === "gradiente") return `grad:${capa.chave}`;
  if (capa.tipo === "arte") return `arte:${capa.imagemId}`;
  return `jogo:${capa.jogoId}`;
}
