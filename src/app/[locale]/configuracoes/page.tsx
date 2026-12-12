import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { getTranslations } from "next-intl/server";
import { ConfiguracoesComMenu } from "@/components/ConfiguracoesComMenu";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function ConfiguracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ secao?: string; steam?: string; discord?: string; error?: string }>;
}) {
  const t = await getTranslations("Configuracoes");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <h1 className="font-display text-2xl font-bold">{t("titulo")}</h1>

        {/* A seção aberta vem da URL (?secao=...), então fica em <Suspense> */}
        <Suspense
          fallback={
            <Carregando />
          }
        >
          <ConfiguracoesComMenu searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
