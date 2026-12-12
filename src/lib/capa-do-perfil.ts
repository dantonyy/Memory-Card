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
  "fogueira",
  "por-do-sol",
  "violeta",
  "arcade",
  "floresta",
  "noite",
] as const;

export type GradienteDaCapa = (typeof GRADIENTES_DA_CAPA)[number];

// Quem não escolheu nada vê este
export const GRADIENTE_PADRAO: GradienteDaCapa = "fogueira";

// CSS de cada gradiente: um ou dois "focos de luz" sobre um fundo escuro,
// nas cores dos três temas do app
export const FUNDO_DOS_GRADIENTES: Record<GradienteDaCapa, string> = {
  fogueira:
    "radial-gradient(120% 90% at 50% 0%, #ff8a5c 0%, transparent 60%), linear-gradient(160deg, #b8431a 0%, #5a2340 55%, #231f29 100%)",
  "por-do-sol":
    "radial-gradient(90% 80% at 80% 10%, #ffc857 0%, transparent 55%), linear-gradient(160deg, #ff8a5c 0%, #b82a62 50%, #3a2352 100%)",
  violeta:
    "radial-gradient(100% 90% at 20% 0%, #9d85ff 0%, transparent 60%), linear-gradient(160deg, #5b3df5 0%, #2b2160 60%, #14121f 100%)",
  arcade:
    "radial-gradient(100% 90% at 80% 0%, #4fd8c4 0%, transparent 60%), linear-gradient(160deg, #0a766a 0%, #14405a 60%, #101418 100%)",
  floresta:
    "radial-gradient(90% 80% at 25% 0%, #a3d977 0%, transparent 55%), linear-gradient(160deg, #2f7d4f 0%, #14463c 55%, #121a17 100%)",
  noite:
    "radial-gradient(60% 60% at 75% 15%, #ffc857 0%, transparent 45%), linear-gradient(160deg, #3b3560 0%, #221d33 55%, #17141a 100%)",
};

export type CapaDoPerfil =
  | { tipo: "gradiente"; chave: GradienteDaCapa }
  | { tipo: "arte"; imagemId: string }
  | { tipo: "jogo"; jogoId: number };

export function lerGradienteDaCapa(valor: unknown): GradienteDaCapa | null {
  // Nomes antigos que ainda podem estar salvos no banco
  const antigos: Record<string, GradienteDaCapa> = {
    aurora: "fogueira",
    neon: "violeta",
    oceano: "arcade",
  };
  const atual = typeof valor === "string" ? (antigos[valor] ?? valor) : valor;
  return GRADIENTES_DA_CAPA.find((chave) => chave === atual) ?? null;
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
