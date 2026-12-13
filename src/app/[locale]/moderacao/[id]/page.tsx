import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { HistoricoDaPessoa } from "@/components/HistoricoDaPessoa";
import { TransicaoPagina } from "@/components/TransicaoPagina";
import { Link } from "@/i18n/navigation";

export default async function HistoricoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const t = await getTranslations("Moderacao");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <Link
            href="/moderacao"
            className="flex min-h-11 items-center text-sm font-semibold text-primaria-clara hover:underline"
          >
            {t("voltar")}
          </Link>
          <h1 className="font-display text-2xl font-bold">{t("historico")}</h1>
        </div>
        <Suspense fallback={<Carregando />}>
          <HistoricoDaPessoa params={params} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
