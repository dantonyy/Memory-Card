import { getTranslations } from "next-intl/server";
import { BotaoDiscord } from "@/components/BotaoDiscord";
import { FormularioCriarConta } from "@/components/FormularioCriarConta";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function CriarContaPage() {
  const t = await getTranslations("CriarConta");
  const ts = await getTranslations("Social");

  return (
    <TransicaoPagina>
      <main className="pagina mx-auto flex w-full max-w-md flex-col gap-6">
        <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>
        <BotaoDiscord />
        <div className="flex items-center gap-3 text-sm text-texto-suave">
          <span className="h-px flex-1 bg-borda" />
          {ts("ou")}
          <span className="h-px flex-1 bg-borda" />
        </div>
        <FormularioCriarConta />
      </main>
    </TransicaoPagina>
  );
}
