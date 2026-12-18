import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { CatalogoDeConquistas } from "@/components/CatalogoDeConquistas";
import { Carregando } from "@/components/Carregando";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function ConquistasPage() {
  const t = await getTranslations("Conquistas");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]">
            {t("pagina.titulo")}
          </h1>
          <p className="text-sm text-texto-suave">{t("pagina.subtitulo")}</p>
        </div>
        <Suspense fallback={<Carregando />}>
          <CatalogoDeConquistas />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
