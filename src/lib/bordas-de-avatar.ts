// Bordas que a pessoa pode escolher para a foto de perfil. O banco guarda só a
// chave (User.bordaDoAvatar); o visual de cada uma está em globals.css
// (classes borda-avatar-*). Nova borda: entra aqui e no CSS, sem migration.
export const BORDAS_DE_AVATAR = [
  "violeta",
  "ciano",
  "ouro",
  "duplo",
  "neon",
  "arco-iris",
] as const;

export type BordaDeAvatar = (typeof BORDAS_DE_AVATAR)[number];

// Valida um texto que veio do navegador (ou do banco)
export function lerBordaDeAvatar(valor: unknown): BordaDeAvatar | null {
  return BORDAS_DE_AVATAR.find((borda) => borda === valor) ?? null;
}

// Classes escritas por extenso para o Tailwind enxergá-las
const CLASSES: Record<BordaDeAvatar, string> = {
  violeta: "borda-avatar-violeta",
  ciano: "borda-avatar-ciano",
  ouro: "borda-avatar-ouro",
  duplo: "borda-avatar-duplo",
  neon: "borda-avatar-neon",
  "arco-iris": "borda-avatar-arco-iris",
};

export function classeDaBordaDeAvatar(valor: unknown): string {
  const borda = lerBordaDeAvatar(valor);
  return borda ? CLASSES[borda] : "";
}
