import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { ehAdmin } from "@/lib/admin";
import { linhasDaNovidade } from "@/lib/novidades";
import { prisma } from "@/lib/prisma";
import { ApagarNovidade } from "./ApagarNovidade";
import { AutorDaNovidade } from "./AutorDaNovidade";
import { FormularioDeNovidade } from "./FormularioDeNovidade";

export async function AdminDeNovidades() {
  if (!(await ehAdmin())) notFound();
  const [t, format, versoes] = await Promise.all([
    getTranslations("Novidades"),
    getFormatter(),
    prisma.siteUpdate.findMany({
      orderBy: { id: "desc" },
      take: 30,
      include: { author: { select: { name: true, username: true } } },
    }),
  ]);

  return (
    <>
      <FormularioDeNovidade />
      <ul className="flex flex-col gap-3">
        {versoes.map((versao) => (
          <li
            key={versao.id}
            className="flex flex-col gap-2 vidro rounded-[20px] border border-luz p-4 md:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-texto-suave">
                  {t("versao", { versao: versao.version })} ·{" "}
                  {format.dateTime(versao.createdAt, {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
                <p className="font-semibold">{versao.title}</p>
                <AutorDaNovidade autor={versao.author} />
              </div>
              <ApagarNovidade id={versao.id} />
            </div>
            <ul className="list-disc pl-5 text-sm text-texto-suave">
              {linhasDaNovidade(versao.body).map((item, indice) => (
                <li key={indice}>{item}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
