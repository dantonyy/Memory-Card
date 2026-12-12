import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { FormularioRedefinirSenha } from "@/components/FormularioRedefinirSenha";
import { CartaoDeAcesso } from "@/components/CartaoDeAcesso";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function RedefinirSenhaPage() {
  const t = await getTranslations("RedefinirSenha");

  return (
    <TransicaoPagina>
      <CartaoDeAcesso titulo={t("titulo")}>
        {/* useSearchParams (o ?token= do link) exige Suspense com Cache Components */}
        <Suspense fallback={null}>
          <FormularioRedefinirSenha />
        </Suspense>
      </CartaoDeAcesso>
    </TransicaoPagina>
  );
}
