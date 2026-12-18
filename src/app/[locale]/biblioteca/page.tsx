import { Suspense } from "react";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// A Biblioteca agora é uma aba do perfil: esta página só manda a pessoa para lá,
// levando junto o filtro, a ordem e a busca (links antigos continuam funcionando).
// O redirect do next-intl não interrompe a função, por isso cada um leva um return.
async function IrParaMinhaBiblioteca({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ordem?: string; q?: string }>;
}) {
  const [locale, sessao, { status, ordem, q }] = await Promise.all([
    getLocale(),
    obterSessao(),
    searchParams,
  ]);

  if (!sessao) {
    redirect({ href: "/entrar", locale });
    return null;
  }

  const pessoa = await prisma.user.findUnique({
    where: { id: sessao.user.id },
    select: { username: true },
  });

  // Sem nome de usuário ainda: Configurações é onde ele se define
  if (!pessoa?.username) {
    redirect({ href: "/configuracoes", locale });
    return null;
  }

  const parametros = new URLSearchParams({ aba: "biblioteca" });
  if (status) parametros.set("status", status);
  if (ordem) parametros.set("ordem", ordem);
  if (q) parametros.set("q", q);

  redirect({ href: `/u/${pessoa.username}?${parametros}`, locale });
  return null;
}

export default function BibliotecaPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ordem?: string; q?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <IrParaMinhaBiblioteca searchParams={searchParams} />
    </Suspense>
  );
}
