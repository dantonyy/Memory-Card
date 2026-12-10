import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BibliotecaDoPerfil } from "./BibliotecaDoPerfil";
import { EstatisticasDoPerfil } from "./EstatisticasDoPerfil";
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

  const ativa = escolherAba(aba, status);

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
    <div className="flex flex-col gap-8">
      <nav
        aria-label={t("abasDoPerfil")}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0"
      >
        {abas.map((item) => (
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

      {ativa === "visao" && (
        <Suspense fallback={null}>
          <VitrineDoPerfil params={params} />
        </Suspense>
      )}

      {ativa === "estatisticas" && (
        <Suspense fallback={null}>
          <EstatisticasDoPerfil params={params} jogoDaUrl={jogo} />
        </Suspense>
      )}

      {ativa === "biblioteca" && (
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="h-64 animate-pulse rounded-cartao bg-cartao"
            />
          }
        >
          <BibliotecaDoPerfil params={params} searchParams={searchParams} />
        </Suspense>
      )}
    </div>
  );
}
