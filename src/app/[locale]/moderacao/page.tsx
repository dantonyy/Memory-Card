import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { PainelDeModeracao } from "@/components/PainelDeModeracao";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function ModeracaoPage() {
  const t = await getTranslations("Moderacao");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <h1 className="font-display text-2xl font-bold">{t("titulo")}</h1>
        <Suspense fallback={<Carregando />}>
          <PainelDeModeracao />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
