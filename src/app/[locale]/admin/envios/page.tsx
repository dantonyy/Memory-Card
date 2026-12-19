import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AdminDeEnvios } from "@/components/AdminDeEnvios";
import { CabecalhoDoAdmin } from "@/components/CabecalhoDoAdmin";
import { Carregando } from "@/components/Carregando";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function EnviosPage({
  searchParams,
}: {
  searchParams: Promise<{ andamento?: string | string[] }>;
}) {
  const t = await getTranslations("Admin");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-[18px]">
        <CabecalhoDoAdmin titulo={t("envios")} />
        <Suspense fallback={<Carregando />}>
          <AdminDeEnvios searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
