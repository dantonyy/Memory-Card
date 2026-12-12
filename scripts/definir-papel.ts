// Define o papel de uma conta (USUARIO, MODERADOR ou ADMIN). Não existe tela para
// isso de propósito: quem não tem acesso ao banco não consegue se promover.
//
// Uso:
//   pnpm exec tsx --env-file=.env scripts/definir-papel.ts <nome-de-usuario> <PAPEL>
//   pnpm exec tsx --env-file=.env scripts/definir-papel.ts fulano ADMIN
import { prisma } from "../src/lib/prisma";

const PAPEIS = ["USUARIO", "MODERADOR", "ADMIN"] as const;

async function main() {
  const [usuario, papel] = process.argv.slice(2);
  const novo = PAPEIS.find((p) => p === papel?.toUpperCase());
  if (!usuario || !novo) {
    throw new Error(`Informe o nome de usuário e o papel (${PAPEIS.join(", ")})`);
  }

  // Mostra em qual banco vai mexer (só o endereço, nunca a senha)
  console.log(`Banco: ${new URL(process.env.DATABASE_URL ?? "").host}`);

  const pessoa = await prisma.user.findUnique({
    where: { username: usuario.replace(/^@/, "").toLowerCase() },
    select: { id: true, username: true, papel: true },
  });
  if (!pessoa) throw new Error(`Não achei ninguém com o usuário "${usuario}"`);

  await prisma.user.update({
    where: { id: pessoa.id },
    data: { papel: novo },
  });
  console.log(`@${pessoa.username}: ${pessoa.papel} -> ${novo}`);

  await prisma.$disconnect();
}

main().catch(async (erro) => {
  console.error("Falhou:", erro instanceof Error ? erro.message : erro);
  await prisma.$disconnect();
  process.exit(1);
});
