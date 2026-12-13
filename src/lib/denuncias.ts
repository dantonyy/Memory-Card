export const MOTIVOS = ["SPAM", "OFFENSIVE", "SPOILER", "OTHER"] as const;
export type Motivo = (typeof MOTIVOS)[number];

export const TAMANHO_DA_MENSAGEM = 500;
// Quanto do texto denunciado fica guardado
export const TAMANHO_DO_TRECHO = 300;
