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
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]">
            {t("titulo")}
          </h1>
          <p className="text-sm text-texto-suave">{t("subtitulo")}</p>
        </div>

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
