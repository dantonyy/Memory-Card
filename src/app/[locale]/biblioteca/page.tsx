import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { getTranslations } from "next-intl/server";
import { ListaDaBiblioteca } from "@/components/ListaDaBiblioteca";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function BibliotecaPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ordem?: string }>;
}) {
  const t = await getTranslations("Biblioteca");

  return (
    <TransicaoPagina>
      <main className="flex flex-col gap-5 px-4 pb-6 md:px-6">
        <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
        <Suspense
          fallback={
            <Carregando />
          }
        >
          <ListaDaBiblioteca searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
