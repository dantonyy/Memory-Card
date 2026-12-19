import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AdminDeNovidades } from "@/components/AdminDeNovidades";
import { CabecalhoDoAdmin } from "@/components/CabecalhoDoAdmin";
import { Carregando } from "@/components/Carregando";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function NovidadesPage() {
  const t = await getTranslations("Admin");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-[18px]">
        <CabecalhoDoAdmin titulo={t("novidades")} />
        <Suspense fallback={<Carregando />}>
          <AdminDeNovidades />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
