import { getTranslations } from "next-intl/server";
import { BotaoDiscord } from "@/components/BotaoDiscord";
import { FormularioEntrar } from "@/components/FormularioEntrar";
import { CartaoDeAcesso } from "@/components/CartaoDeAcesso";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function EntrarPage() {
  const t = await getTranslations("Entrar");
  const ts = await getTranslations("Social");

  return (
    <TransicaoPagina>
      <CartaoDeAcesso titulo={t("titulo")}>
        <BotaoDiscord />
        <div className="flex items-center gap-3 text-sm text-texto-suave">
          <span className="h-px flex-1 bg-borda" />
          {ts("ou")}
          <span className="h-px flex-1 bg-borda" />
        </div>
        <FormularioEntrar />
      </CartaoDeAcesso>
    </TransicaoPagina>
  );
}
