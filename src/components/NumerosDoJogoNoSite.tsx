import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";

// Números somados de todo mundo que tem o jogo na biblioteca. São só totais (nunca
// mostram quem é), então entram também as pessoas com perfil ou biblioteca privados.
export async function NumerosDoJogoNoSite({ gameId }: { gameId: number }) {
  const t = await getTranslations("NumerosDoJogo");

  const naoBloqueada = { blockedAt: null };
  const [geral, zeraram] = await Promise.all([
    prisma.libraryEntry.aggregate({
      where: { gameId, user: naoBloqueada },
      _count: { _all: true },
      _sum: { minutesPlayed: true },
    }),
    prisma.libraryEntry.count({
      where: { gameId, status: "COMPLETED", user: naoBloqueada },
    }),
  ]);

  const naBiblioteca = geral._count._all;
  // Ninguém tem o jogo: o bloco some em vez de mostrar uma fileira de zeros
  if (naBiblioteca === 0) return null;

  // Minutos viram horas com uma casa (as horas de origens diferentes são de cada
  // pessoa, então somar entre pessoas não mistura nada)
  const horas = Math.round(((geral._sum.minutesPlayed ?? 0) / 60) * 10) / 10;

  const numeros = [
    { chave: "naBiblioteca", texto: t("numero", { n: naBiblioteca }) },
    { chave: "zeraram", texto: t("numero", { n: zeraram }) },
    { chave: "horas", texto: t("horasValor", { horas }) },
  ];

  return (
    <section
      aria-labelledby="numeros-site-titulo"
      className="vidro rounded-[20px] border border-luz p-4 md:p-5"
    >
      <h2 id="numeros-site-titulo" className="font-display text-lg font-bold">
        {t("titulo")}
      </h2>
      <ul className="mt-3 grid grid-cols-3 gap-3">
        {numeros.map((numero) => (
          <li
            key={numero.chave}
            className="flex flex-col gap-1 rounded-2xl border border-white/[.07] bg-white/[.04] p-3"
          >
            <span className="font-display text-xl leading-none">
              {numero.texto}
            </span>
            <span className="text-xs text-texto-suave">{t(numero.chave)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
