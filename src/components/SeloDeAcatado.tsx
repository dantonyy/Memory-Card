import { useTranslations } from "next-intl";
import type { TipoDeEnvio } from "@/lib/envios";

// Destaque de quando a ideia foi aproveitada ou o bug foi corrigido
export function SeloDeAcatado({
  tipo,
  versao,
}: {
  tipo: TipoDeEnvio;
  versao: string | null;
}) {
  const t = useTranslations("Envios");

  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-nota px-4 py-3 text-fundo">
      <span className="font-display text-base font-bold">
        ✓ {t(`acatado.${tipo}`)}
      </span>
      {versao && (
        <span className="text-sm font-bold">
          {t("naVersao", { versao })}
        </span>
      )}
    </p>
  );
}
