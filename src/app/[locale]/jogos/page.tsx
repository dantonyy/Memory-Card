import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { getTranslations } from "next-intl/server";
import { ListaDeJogos } from "@/components/ListaDeJogos";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function JogosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; pagina?: string }>;
}) {
  const t = await getTranslations("Catalogo");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]">
          {t("titulo")}
        </h1>
        <Suspense
          fallback={
            <Carregando />
          }
        >
          <ListaDeJogos searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
