import { getFormatter, getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";

export async function NumerosDaBiblioteca({ pessoaId }: { pessoaId: string }) {
  const [t, format, total, zerados, tempo] = await Promise.all([
    getTranslations("PerfilPublico"),
    getFormatter(),
    prisma.libraryEntry.count({ where: { userId: pessoaId } }),
    prisma.libraryEntry.count({
      where: { userId: pessoaId, status: "COMPLETED" },
    }),
    prisma.libraryEntry.aggregate({
      where: { userId: pessoaId },
      _sum: { minutesPlayed: true },
    }),
  ]);

  const horas = Math.round((tempo._sum.minutesPlayed ?? 0) / 60);

  const numeros = [
    {
      rotulo: t("numJogos"),
      valor: format.number(total),
      cor: "text-texto",
    },
    {
      rotulo: t("numZerados"),
      valor: format.number(zerados),
      cor: "text-amarelo",
    },
    {
      rotulo: t("numHoras"),
      valor: `${format.number(horas)} h`,
      cor: "text-primaria-clara",
    },
  ];

  return (
    <dl className="flex justify-around gap-3 border-y border-luz py-3.5 text-center">
      {numeros.map((numero) => (
        <div
          key={numero.rotulo}
          className="flex flex-col-reverse items-center"
        >
          <dt className="text-[11px] text-texto-suave">{numero.rotulo}</dt>
          <dd className={`font-display text-xl ${numero.cor}`}>
            {numero.valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}
