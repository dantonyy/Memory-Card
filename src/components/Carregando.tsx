"use client";

import { useTranslations } from "next-intl";

// Indicador padrão de "carregando" para os <Suspense fallback>. Em vez de um bloco
// cinza mudo, mostra um ícone girando e o texto, para a pessoa saber que a página
// não travou. "classe" define altura e cantos (padrão: bloco de 16rem).
export function Carregando({
  classe = "h-64 rounded-[20px]",
}: {
  classe?: string;
}) {
  const t = useTranslations("Carregando");

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-center gap-3 vidro border border-luz text-sm font-semibold text-texto-suave ${classe}`}
    >
      <span
        aria-hidden="true"
        className="size-5 shrink-0 animate-spin rounded-full border-2 border-white/15 border-t-primaria-clara motion-reduce:animate-none"
      />
      {t("texto")}
    </div>
  );
}
