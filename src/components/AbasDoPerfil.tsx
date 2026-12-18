import { Suspense } from "react";
import { Carregando } from "./Carregando";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { buscarAcessoAoPerfil } from "@/lib/acesso-ao-perfil";
import { BibliotecaDoPerfil } from "./BibliotecaDoPerfil";
import { ConquistasDoPerfil } from "./ConquistasDoPerfil";
import { AtividadesDoPerfil } from "./AtividadesDoPerfil";
import { EstatisticasDoPerfil } from "./EstatisticasDoPerfil";
import { PerfilPrivado } from "./PerfilPrivado";
import { VitrineDoPerfil } from "./VitrineDoPerfil";

type AbaDoPerfil =
  | "visao"
  | "biblioteca"
  | "estatisticas"
  | "conquistas";

// A aba vem da URL (?aba=...). Links antigos da biblioteca (?status=...)
// continuam abrindo a aba Biblioteca.
function escolherAba(aba?: string, status?: string): AbaDoPerfil {
  if (
    aba === "biblioteca" ||
    aba === "estatisticas" ||
    aba === "conquistas"
  ) {
    return aba;
  }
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
    {
      valor: "conquistas",
      href: `/u/${usuario}?aba=conquistas`,
      texto: t("abaConquistas"),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <nav
        aria-label={t("abasDoPerfil")}
        className="-mx-4 -my-3 flex gap-2 overflow-x-auto px-4 py-3 md:mx-0 md:my-0 md:flex-wrap md:overflow-visible md:p-0"
      >
        {abas
          .filter((item) => item.valor !== "biblioteca" || veBiblioteca)
          .map((item) => (
          <Link
            key={item.valor}
            href={item.href}
            scroll={false}
            aria-current={item.valor === ativa ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center rounded-full px-5 text-sm font-bold ${
              item.valor === ativa
                ? "bg-linear-to-b from-[#9B6BFF] to-[#7B3CFF] text-white shadow-[0_0_20px_rgba(139,92,246,.45)]"
                : "vidro border border-luz text-[#E2DDF5] hover:border-primaria-clara"
            }`}
          >
            {item.texto}
          </Link>
        ))}
      </nav>

      {ativa === "visao" && (
        <div className="flex min-w-0 flex-col gap-6">
          <Suspense fallback={<Carregando />}>
            <VitrineDoPerfil params={params} />
          </Suspense>
          {dono && (
            <Suspense fallback={null}>
              <AtividadesDoPerfil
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

      {ativa === "conquistas" && dono && (
        <Suspense fallback={<Carregando />}>
          <ConquistasDoPerfil
            pessoaId={dono.id}
            veBiblioteca={veBiblioteca}
            souEu={sessao?.user.id === dono.id}
          />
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
