import { getTranslations } from "next-intl/server";
import { FormularioEsqueciSenha } from "@/components/FormularioEsqueciSenha";
import { CartaoDeAcesso } from "@/components/CartaoDeAcesso";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function EsqueciSenhaPage() {
  const t = await getTranslations("EsqueciSenha");

  return (
    <TransicaoPagina>
      <CartaoDeAcesso titulo={t("titulo")}>
        <FormularioEsqueciSenha />
      </CartaoDeAcesso>
    </TransicaoPagina>
  );
}
