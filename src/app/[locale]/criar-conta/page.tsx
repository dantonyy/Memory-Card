import { getTranslations } from "next-intl/server";
import { BotaoDiscord } from "@/components/BotaoDiscord";
import { FormularioCriarConta } from "@/components/FormularioCriarConta";
import { CartaoDeAcesso } from "@/components/CartaoDeAcesso";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function CriarContaPage() {
  const t = await getTranslations("CriarConta");
  const ts = await getTranslations("Social");

  return (
    <TransicaoPagina>
      <CartaoDeAcesso titulo={t("titulo")} subtitulo={t("subtitulo")}>
        <BotaoDiscord />
        <div className="flex items-center gap-3 text-sm text-texto-suave">
          <span className="h-px flex-1 bg-white/10" />
          {ts("ou")}
          <span className="h-px flex-1 bg-white/10" />
        </div>
        <FormularioCriarConta />
      </CartaoDeAcesso>
    </TransicaoPagina>
  );
}
