import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { getTranslations } from "next-intl/server";
import { Conexoes } from "@/components/Conexoes";
import { ContasDeJogos } from "@/components/ContasDeJogos";
import { TransicaoPagina } from "@/components/TransicaoPagina";
import { VisibilidadeDasConexoes } from "@/components/VisibilidadeDasConexoes";

export default async function ConexoesPage({
  searchParams,
}: {
  searchParams: Promise<{ steam?: string; discord?: string; error?: string }>;
}) {
  const t = await getTranslations("Conexoes");

  return (
    <TransicaoPagina>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
        <Suspense fallback={<Carregando classe="h-24 rounded-cartao" />}>
          <Conexoes searchParams={searchParams} />
        </Suspense>

        <Suspense fallback={<Carregando classe="h-24 rounded-cartao" />}>
          <ContasDeJogos />
        </Suspense>

        <Suspense fallback={<Carregando classe="h-24 rounded-cartao" />}>
          <VisibilidadeDasConexoes />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
