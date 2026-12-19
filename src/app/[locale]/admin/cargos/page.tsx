import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { CabecalhoDoAdmin } from "@/components/CabecalhoDoAdmin";
import { Carregando } from "@/components/Carregando";
import { ListaDeCargos } from "@/components/ListaDeCargos";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function CargosPage({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string | string[] }>;
}) {
  const t = await getTranslations("Admin");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-[18px]">
        <CabecalhoDoAdmin titulo={t("cargos")} />
        <Suspense fallback={<Carregando />}>
          <ListaDeCargos searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
