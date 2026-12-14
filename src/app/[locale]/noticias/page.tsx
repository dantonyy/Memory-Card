import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { ListaDeNoticias } from "@/components/ListaDeNoticias";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function NoticiasPage() {
  const t = await getTranslations("Noticias");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-5">
        <div>
          <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
          <p className="text-sm text-texto-suave">{t("subtitulo")}</p>
        </div>
        <Suspense fallback={<Carregando />}>
          <ListaDeNoticias />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
