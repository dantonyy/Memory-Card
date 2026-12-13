import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { MinhasDenuncias } from "@/components/MinhasDenuncias";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function DenunciasPage() {
  const t = await getTranslations("Denuncias");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <h1 className="font-display text-2xl font-bold">{t("titulo")}</h1>
        <Suspense fallback={<Carregando />}>
          <MinhasDenuncias />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
