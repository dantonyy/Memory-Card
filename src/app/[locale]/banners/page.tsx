import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { ListaDeBanners } from "@/components/ListaDeBanners";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function BannersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; jogo?: string | string[] }>;
}) {
  const t = await getTranslations("Banners");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-5">
        <div>
          <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
          <p className="text-sm text-texto-suave">{t("subtitulo")}</p>
        </div>
        {/* A busca e os desejos de quem está logado só existem no pedido */}
        <Suspense fallback={<Carregando />}>
          <ListaDeBanners searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
