import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { ListaDeNoticias } from "@/components/ListaDeNoticias";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function NoticiasPage() {
  const t = await getTranslations("Noticias");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]">
            {t("titulo")}
          </h1>
          <p className="text-sm text-texto-suave">{t("subtitulo")}</p>
        </div>
        <Suspense fallback={<Carregando />}>
          <ListaDeNoticias />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
