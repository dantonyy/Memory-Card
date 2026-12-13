import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { Comunidade } from "@/components/Comunidade";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function ComunidadePage({
  searchParams,
}: {
  searchParams: Promise<{ jogo?: string }>;
}) {
  const t = await getTranslations("Comunidade");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-5">
        <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
        <Suspense fallback={<Carregando />}>
          <Comunidade searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
