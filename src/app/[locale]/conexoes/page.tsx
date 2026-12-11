import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Conexoes } from "@/components/Conexoes";
import { ContasDeJogos } from "@/components/ContasDeJogos";
import { TransicaoPagina } from "@/components/TransicaoPagina";
import { VisibilidadeDasConexoes } from "@/components/VisibilidadeDasConexoes";

export default async function ConexoesPage({
  searchParams,
}: {
  searchParams: Promise<{ steam?: string; error?: string }>;
}) {
  const t = await getTranslations("Conexoes");

  return (
    <TransicaoPagina>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
        <Suspense
          fallback={
            <div className="h-24 animate-pulse rounded-cartao bg-cartao" />
          }
        >
          <Conexoes searchParams={searchParams} />
        </Suspense>

        <Suspense
          fallback={
            <div className="h-24 animate-pulse rounded-cartao bg-cartao" />
          }
        >
          <ContasDeJogos />
        </Suspense>

        <Suspense fallback={null}>
          <VisibilidadeDasConexoes />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
