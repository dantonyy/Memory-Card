import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { CabecalhoDoAdmin } from "@/components/CabecalhoDoAdmin";
import { Carregando } from "@/components/Carregando";
import { NumerosAdmin } from "@/components/NumerosAdmin";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function NumerosPage() {
  const t = await getTranslations("Admin");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-[18px]">
        <CabecalhoDoAdmin titulo={t("numeros")} />
        <Suspense fallback={<Carregando />}>
          <NumerosAdmin />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
