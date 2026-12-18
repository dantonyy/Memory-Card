import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AdminDeBanners } from "@/components/AdminDeBanners";
import { Carregando } from "@/components/Carregando";
import { TransicaoPagina } from "@/components/TransicaoPagina";
import { Link } from "@/i18n/navigation";

export default async function BannersAdminPage() {
  const [t, tAdmin] = await Promise.all([
    getTranslations("AdminBanners"),
    getTranslations("Admin"),
  ]);

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <Link
            href="/admin"
            className="flex min-h-11 items-center text-sm font-semibold text-primaria-clara hover:underline"
          >
            {tAdmin("voltar")}
          </Link>
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]">
            {t("titulo")}
          </h1>
          <p className="text-sm text-texto-suave">{t("subtitulo")}</p>
        </div>
        <Suspense fallback={<Carregando />}>
          <AdminDeBanners />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
