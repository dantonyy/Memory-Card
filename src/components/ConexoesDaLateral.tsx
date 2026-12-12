import { buscarAcessoAoPerfil } from "@/lib/acesso-ao-perfil";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { ConexoesDoPerfil } from "./ConexoesDoPerfil";

// Conexões na lateral do perfil, abaixo do cartão da pessoa.
// Perfil privado: quem não foi aceito não vê.
export async function ConexoesDaLateral({
  params,
}: {
  params: Promise<{ usuario: string }>;
}) {
  const { usuario } = await params;
  const [dono, sessao] = await Promise.all([
    prisma.user.findUnique({
      where: { username: usuario.toLowerCase() },
      select: { id: true, profilePublic: true },
    }),
    obterSessao(),
  ]);
  // Se a pessoa não existe, o cabeçalho já mostrou o 404.
  if (!dono) return null;

  const acesso = await buscarAcessoAoPerfil(dono, sessao?.user.id ?? null);
  if (!acesso.pode) return null;

  return (
    <ConexoesDoPerfil pessoaId={dono.id} souEu={sessao?.user.id === dono.id} />
  );
}
