import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { ListaDeMembros } from "@/components/ListaDeMembros";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function PessoasPage({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string | string[]; pagina?: string }>;
}) {
  const t = await getTranslations("Pessoas");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]">
          {t("titulo")}
        </h1>
        <Suspense fallback={<Carregando />}>
          <ListaDeMembros searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
