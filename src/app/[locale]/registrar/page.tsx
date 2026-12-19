import { getTranslations } from "next-intl/server";
import { BuscaParaRegistrar } from "@/components/BuscaParaRegistrar";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function RegistrarPage() {
  const t = await getTranslations("Registrar");

  return (
    <TransicaoPagina>
      <main className="pagina mx-auto flex w-full max-w-2xl flex-col gap-[18px]">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]">
            {t("titulo")}
          </h1>
          <p className="text-sm text-texto-suave">{t("explicacao")}</p>
        </div>
        <BuscaParaRegistrar />
      </main>
    </TransicaoPagina>
  );
}
