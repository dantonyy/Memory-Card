import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { PainelAdmin } from "@/components/PainelAdmin";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function AdminPage() {
  const t = await getTranslations("Admin");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <h1 className="font-display text-2xl font-bold">{t("titulo")}</h1>
        {/* Ler quem está logado só dá em tempo de requisição: <Suspense> */}
        <Suspense fallback={<Carregando />}>
          <PainelAdmin />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
