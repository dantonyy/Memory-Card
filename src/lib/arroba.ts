// Quando o site cita alguém, mostra o @usuário.
// Conta que ainda não escolheu o usuário aparece com o nome.
export function arroba(pessoa: {
  name: string;
  username?: string | null;
}): string {
  return pessoa.username ? `@${pessoa.username}` : pessoa.name;
}
