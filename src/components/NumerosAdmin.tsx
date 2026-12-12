import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { ehAdmin } from "@/lib/admin";
import { numerosVisiveisNaInicial } from "@/lib/configuracoes-do-site";
import { calcularNumerosDoSite } from "@/lib/estatisticas-do-site";
import { prisma } from "@/lib/prisma";
import { MostrarNumerosNaInicial } from "./MostrarNumerosNaInicial";

const NUMEROS = [
  "usuarios",
  "novosUsuarios",
  "ativos1d",
  "ativos7d",
  "ativos30d",
  "jogosNoCatalogo",
  "entradasBiblioteca",
  "zerados",
  "horasJogadas",
  "avaliacoes",
  "contasSteam",
  "contasDiscord",
  "contasGacha",
  "pullsImportados",
] as const;

// Colunas do histórico (as outras ficam só no banco)
const COLUNAS = [
  "usuarios",
  "novosUsuarios",
  "ativos7d",
  "entradasBiblioteca",
  "pullsImportados",
] as const;

export async function NumerosAdmin() {
  if (!(await ehAdmin())) notFound();
  const [t, format] = await Promise.all([
    getTranslations("Admin"),
    getFormatter(),
  ]);

  const [visivel, agora, fotos] = await Promise.all([
    numerosVisiveisNaInicial(),
    calcularNumerosDoSite(),
    prisma.siteStatDaily.findMany({ orderBy: { dia: "desc" }, take: 30 }),
  ]);

  return (
    <>
      <MostrarNumerosNaInicial visivel={visivel} />

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-bold">{t("agora")}</h2>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {NUMEROS.map((chave) => (
            <div
              key={chave}
              className="flex min-w-0 flex-col-reverse gap-1 rounded-2xl bg-cartao p-4"
            >
              <dt className="text-xs text-texto-suave">
                {t(`numero.${chave}`)}
              </dt>
              <dd className="font-display text-2xl font-bold text-primaria-clara">
                {format.number(agora[chave])}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-lg font-bold">{t("historico")}</h2>
          <p className="text-sm text-texto-suave">{t("historicoAjuda")}</p>
        </div>
        {/* No celular a tabela rola de lado */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-right text-sm">
            <thead className="text-xs text-texto-suave">
              <tr>
                <th scope="col" className="py-2 text-left font-semibold">
                  {t("dia")}
                </th>
                {COLUNAS.map((chave) => (
                  <th key={chave} scope="col" className="py-2 pl-3 font-semibold">
                    {t(`numero.${chave}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-borda">
              {fotos.map((foto) => (
                <tr key={foto.dia.toISOString()}>
                  <th scope="row" className="py-2 text-left font-normal">
                    {/* A data é guardada à meia-noite UTC do dia de Brasília */}
                    {format.dateTime(foto.dia, {
                      day: "2-digit",
                      month: "2-digit",
                      timeZone: "UTC",
                    })}
                  </th>
                  {COLUNAS.map((chave) => (
                    <td key={chave} className="py-2 pl-3">
                      {format.number(foto[chave])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
