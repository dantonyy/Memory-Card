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
      cor: "text-nota",
    },
    {
      rotulo: t("numHoras"),
      valor: `${format.number(horas)} h`,
      cor: "text-primaria",
    },
  ];

  return (
    <dl className="grid grid-cols-3 gap-3 md:flex md:flex-wrap">
      {numeros.map((numero) => (
        <div
          key={numero.rotulo}
          className="flex flex-col-reverse items-center rounded-2xl bg-cartao-2 px-4 py-3 text-center md:min-w-[110px] md:items-start md:text-left"
        >
          <dt className="text-xs text-texto-suave">{numero.rotulo}</dt>
          <dd className={`font-display text-2xl font-bold ${numero.cor}`}>
            {numero.valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}
