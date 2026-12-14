import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AdminDeNovidades } from "@/components/AdminDeNovidades";
import { Carregando } from "@/components/Carregando";
import { TransicaoPagina } from "@/components/TransicaoPagina";
import { Link } from "@/i18n/navigation";

export default async function NovidadesPage() {
  const t = await getTranslations("Admin");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <Link
            href="/admin"
            className="flex min-h-11 items-center text-sm font-semibold text-primaria-clara hover:underline"
          >
            {t("voltar")}
          </Link>
          <h1 className="font-display text-2xl font-bold">{t("novidades")}</h1>
        </div>
        <Suspense fallback={<Carregando />}>
          <AdminDeNovidades />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
