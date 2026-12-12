import { getTranslations } from "next-intl/server";
import { BuscaParaRegistrar } from "@/components/BuscaParaRegistrar";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function RegistrarPage() {
  const t = await getTranslations("Registrar");

  return (
    <TransicaoPagina>
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-3 pb-6 md:px-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
          <p className="text-sm text-texto-suave">{t("explicacao")}</p>
        </div>
        <BuscaParaRegistrar />
      </main>
    </TransicaoPagina>
  );
}
