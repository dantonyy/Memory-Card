import { Suspense } from "react";
import { Carregando } from "./Carregando";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { buscarAcessoAoPerfil } from "@/lib/acesso-ao-perfil";
import { BibliotecaDoPerfil } from "./BibliotecaDoPerfil";
import { ConexoesDoPerfil } from "./ConexoesDoPerfil";
import { DiarioDoPerfil } from "./DiarioDoPerfil";
import { EstatisticasDoPerfil } from "./EstatisticasDoPerfil";
import { PerfilPrivado } from "./PerfilPrivado";
import { VitrineDoPerfil } from "./VitrineDoPerfil";

type AbaDoPerfil = "visao" | "biblioteca" | "estatisticas";

// A aba vem da URL (?aba=...). Links antigos da biblioteca (?status=...)
// continuam abrindo a aba Biblioteca.
function escolherAba(aba?: string, status?: string): AbaDoPerfil {
  if (aba === "biblioteca" || aba === "estatisticas") return aba;
  if (aba === undefined && status !== undefined) return "biblioteca";
  return "visao";
}

export async function AbasDoPerfil({
  params,
  searchParams,
}: {
  params: Promise<{ usuario: string }>;
  searchParams: Promise<{ aba?: string; status?: string; jogo?: string }>;
}) {
  const { usuario } = await params;
  const { aba, status, jogo } = await searchParams;
  const t = await getTranslations("PerfilPublico");

  // Biblioteca privada: só a própria pessoa vê a aba. Para os outros ela some, e um
  // link direto para ela cai na Visão geral.
  const [dono, sessao] = await Promise.all([
    prisma.user.findUnique({
      where: { username: usuario.toLowerCase() },
      select: { id: true, libraryPublic: true, profilePublic: true },
    }),
    obterSessao(),
  ]);

  // Perfil privado: quem não foi aceito não vê abas nem conteúdo, só o aviso
  if (dono) {
    const acesso = await buscarAcessoAoPerfil(dono, sessao?.user.id ?? null);
    if (!acesso.pode) {
      return (
        <PerfilPrivado
          logado={sessao !== null}
          pedidoEnviado={acesso.pedidoEnviado}
        />
      );
    }
  }

  const veBiblioteca =
    !dono || dono.libraryPublic || sessao?.user.id === dono.id;

  const abaPedida = escolherAba(aba, status);
  const ativa: AbaDoPerfil =
    abaPedida === "biblioteca" && !veBiblioteca ? "visao" : abaPedida;

  const abas: { valor: AbaDoPerfil; href: string; texto: string }[] = [
    { valor: "visao", href: `/u/${usuario}`, texto: t("abaVisaoGeral") },
    {
      valor: "biblioteca",
      href: `/u/${usuario}?aba=biblioteca`,
      texto: t("abaBiblioteca"),
    },
    {
      valor: "estatisticas",
      href: `/u/${usuario}?aba=estatisticas`,
      texto: t("abaEstatisticas"),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <nav
        aria-label={t("abasDoPerfil")}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0"
      >
        {abas
          .filter((item) => item.valor !== "biblioteca" || veBiblioteca)
          .map((item) => (
          <Link
            key={item.valor}
            href={item.href}
            scroll={false}
            aria-current={item.valor === ativa ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center rounded-full px-5 text-sm font-semibold ${
              item.valor === ativa
                ? "bg-primaria text-sobre-primaria"
                : "bg-cartao text-texto shadow-suave"
            }`}
          >
            {item.texto}
          </Link>
        ))}
      </nav>

      {/* Computador: vitrine e diário à esquerda, conexões à direita */}
      {ativa === "visao" && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex min-w-0 flex-col gap-6">
            <Suspense fallback={<Carregando />}>
              <VitrineDoPerfil params={params} />
            </Suspense>
            {/* O diário é parte da biblioteca: respeita a mesma privacidade */}
            {dono && veBiblioteca && (
              <Suspense fallback={null}>
                <DiarioDoPerfil
                  pessoaId={dono.id}
                  hrefDaBiblioteca={`/u/${usuario}?aba=biblioteca`}
                />
              </Suspense>
            )}
          </div>

          {dono && (
            <Suspense fallback={null}>
              <ConexoesDoPerfil
                pessoaId={dono.id}
                souEu={sessao?.user.id === dono.id}
              />
            </Suspense>
          )}
        </div>
      )}

      {ativa === "estatisticas" && (
        <Suspense fallback={<Carregando />}>
          <EstatisticasDoPerfil params={params} jogoDaUrl={jogo} />
        </Suspense>
      )}

      {ativa === "biblioteca" && (
        <Suspense
          fallback={
            <Carregando />
          }
        >
          <BibliotecaDoPerfil params={params} searchParams={searchParams} />
        </Suspense>
      )}
    </div>
  );
}
