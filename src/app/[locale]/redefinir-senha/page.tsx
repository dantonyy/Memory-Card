import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { FormularioRedefinirSenha } from "@/components/FormularioRedefinirSenha";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function RedefinirSenhaPage() {
  const t = await getTranslations("RedefinirSenha");

  return (
    <TransicaoPagina>
      <main className="pagina mx-auto flex w-full max-w-md flex-col gap-6">
        <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
        {/* useSearchParams (o ?token= do link) exige Suspense com Cache Components */}
        <Suspense fallback={null}>
          <FormularioRedefinirSenha />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
