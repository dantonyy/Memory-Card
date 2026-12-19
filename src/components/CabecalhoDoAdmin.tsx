import { getTranslations } from "next-intl/server";
import { AbasDoAdmin } from "./AbasDoAdmin";

// Título, subtítulo e abas de todas as telas de administração
export async function CabecalhoDoAdmin({
  titulo,
  subtitulo,
}: {
  titulo: string;
  subtitulo?: string;
}) {
  const t = await getTranslations("Admin");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]">
          {titulo}
        </h1>
        <p className="text-sm text-texto-suave">{subtitulo ?? t("subtitulo")}</p>
      </div>
      <AbasDoAdmin />
    </div>
  );
}
