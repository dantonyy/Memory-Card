import { getTranslations } from "next-intl/server";
import { ehAdmin } from "@/lib/admin";
import { CabecalhoDoAdmin } from "./CabecalhoDoAdmin";

const classeTitulo =
  "font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]";

// Título e subtítulo da Moderação. Só quem é administrador vê as abas da administração
export async function CabecalhoDaModeracao() {
  const t = await getTranslations("Moderacao");

  if (await ehAdmin()) {
    return <CabecalhoDoAdmin titulo={t("titulo")} subtitulo={t("subtitulo")} />;
  }

  return (
    <div className="flex flex-col gap-1.5">
      <h1 className={classeTitulo}>{t("titulo")}</h1>
      <p className="text-sm text-texto-suave">{t("subtitulo")}</p>
    </div>
  );
}

export async function TituloDaModeracao() {
  const t = await getTranslations("Moderacao");
  return <h1 className={classeTitulo}>{t("titulo")}</h1>;
}
