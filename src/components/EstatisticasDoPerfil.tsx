import Image from "next/image";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { JogoGacha } from "@/lib/gacha";
import { buscarCapasDosJogosGacha } from "@/lib/gacha-capas";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { urlCapa } from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { ResumoGacha } from "./ResumoGacha";

type Guia = { slug: string; game: JogoGacha };

export async function EstatisticasDoPerfil({
  params,
  jogoDaUrl,
}: {
  params: Promise<{ usuario: string }>;
  jogoDaUrl?: string;
}) {
  const { usuario } = await params;
  const [t, sessao, capas] = await Promise.all([
    getTranslations("Gacha"),
    obterSessao(),
    buscarCapasDosJogosGacha(),
  ]);

  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true },
  });
  // Se a pessoa não existe, o cabeçalho já mostrou o 404.
  if (!dono) return null;

  const souEu = sessao?.user.id === dono.id;

  // Guias: um item por jogo que já tem estatísticas prontas (por enquanto só o
  // Genshin). Visitante só vê se o dono tornou o histórico público.
  const guias: Guia[] = [];
  const genshin = await prisma.gachaAccount.findFirst({
    where: { userId: dono.id, game: "GENSHIN" },
    select: { historyPublic: true },
  });
  if (genshin && (souEu || genshin.historyPublic)) {
    guias.push({ slug: "genshin", game: "GENSHIN" });
  }

  if (guias.length === 0) return null;

  const ativo = guias.find((g) => g.slug === jogoDaUrl) ?? guias[0];

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start">
      <nav
        aria-label={t("titulo")}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:w-64 md:shrink-0 md:flex-col md:overflow-visible md:px-0"
      >
        {guias.map((guia) => {
          const ehAtivo = guia.slug === ativo.slug;
          const capaId = capas[guia.game];
          return (
            <Link
              key={guia.slug}
              href={`/u/${usuario}?aba=estatisticas&jogo=${guia.slug}`}
              scroll={false}
              aria-current={ehAtivo ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-3 rounded-2xl border p-2 pr-4 ${
                ehAtivo
                  ? "border-primaria-clara bg-primaria/20"
                  : "border-transparent bg-cartao shadow-suave"
              }`}
            >
              <span className="relative block aspect-[3/4] w-9 shrink-0 overflow-hidden rounded-lg bg-cartao-2 md:w-11">
                {capaId ? (
                  <Image
                    src={urlCapa(capaId)}
                    alt=""
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex size-full items-center justify-center font-display text-xs font-bold"
                  >
                    {NOME_DO_JOGO[guia.game].slice(0, 2)}
                  </span>
                )}
              </span>
              <span className="text-sm font-semibold">
                {NOME_DO_JOGO[guia.game]}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="min-w-0 flex-1">
        {ativo.game === "GENSHIN" && (
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="h-64 animate-pulse rounded-cartao bg-cartao"
              />
            }
          >
            <ResumoGacha params={params} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
