import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { FaleConosco } from "@/components/FaleConosco";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function FaleConoscoPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string | string[] }>;
}) {
  const t = await getTranslations("Envios");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-bold">{t("titulo")}</h1>
          <p className="text-sm text-texto-suave">{t("subtitulo")}</p>
        </div>
        <Suspense fallback={<Carregando />}>
          <FaleConosco searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
