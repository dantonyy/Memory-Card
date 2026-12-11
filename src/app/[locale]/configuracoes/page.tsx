import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ConfiguracoesComMenu } from "@/components/ConfiguracoesComMenu";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function ConfiguracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ secao?: string }>;
}) {
  const t = await getTranslations("Configuracoes");

  return (
    <TransicaoPagina>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
        <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>

        {/* A seção aberta vem da URL (?secao=...), então fica em <Suspense> */}
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="h-64 animate-pulse rounded-cartao bg-cartao"
            />
          }
        >
          <ConfiguracoesComMenu searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
