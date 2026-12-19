import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { CabecalhoDoAdmin } from "@/components/CabecalhoDoAdmin";
import { Carregando } from "@/components/Carregando";
import { PainelAdmin } from "@/components/PainelAdmin";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function AdminPage() {
  const t = await getTranslations("Admin");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-[18px]">
        <CabecalhoDoAdmin titulo={t("titulo")} />
        {/* Ler quem está logado só dá em tempo de requisição: <Suspense> */}
        <Suspense fallback={<Carregando />}>
          <PainelAdmin />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
