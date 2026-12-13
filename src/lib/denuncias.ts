export const MOTIVOS = ["SPAM", "OFFENSIVE", "SPOILER", "OTHER"] as const;
export type Motivo = (typeof MOTIVOS)[number];
