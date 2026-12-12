import { getTranslations } from "next-intl/server";
import { FormularioEsqueciSenha } from "@/components/FormularioEsqueciSenha";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function EsqueciSenhaPage() {
  const t = await getTranslations("EsqueciSenha");

  return (
    <TransicaoPagina>
      <main className="pagina mx-auto flex w-full max-w-md flex-col gap-6">
        <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
        <FormularioEsqueciSenha />
      </main>
    </TransicaoPagina>
  );
}
