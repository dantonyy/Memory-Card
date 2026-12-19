import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AdminDeBanners } from "@/components/AdminDeBanners";
import { CabecalhoDoAdmin } from "@/components/CabecalhoDoAdmin";
import { Carregando } from "@/components/Carregando";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function BannersAdminPage() {
  const t = await getTranslations("AdminBanners");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-[18px]">
        <CabecalhoDoAdmin titulo={t("titulo")} subtitulo={t("subtitulo")} />
        <Suspense fallback={<Carregando />}>
          <AdminDeBanners />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
