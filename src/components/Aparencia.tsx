"use client";

import { useTranslations } from "next-intl";
import { EscolherCorDoSite } from "./EscolherCorDoSite";
import { SeletorIdioma } from "./SeletorIdioma";
import { ToggleTema } from "./ToggleTema";

// Seção "Aparência" de Configurações: tema de cores, modo (claro/escuro) e idioma.
// Funciona logada ou não (sem login, vale só neste aparelho).
export function Aparencia() {
  const t = useTranslations("Configuracoes");

  return (
    <section aria-labelledby="aparencia-titulo" className="flex flex-col gap-4">
      <h2 id="aparencia-titulo" className="font-display text-2xl font-semibold">
        {t("aparencia")}
      </h2>

      {/* Tema de cores */}
      <EscolherCorDoSite />

      {/* Claro ou escuro */}
      <div className="flex items-center justify-between gap-3 rounded-cartao bg-cartao-2 p-4">
        <span className="text-sm font-semibold">{t("modo")}</span>
        <ToggleTema />
      </div>

      {/* Idioma */}
      <div className="flex items-center justify-between gap-3 rounded-cartao bg-cartao-2 p-4">
        <span className="text-sm font-semibold">{t("idioma")}</span>
        <SeletorIdioma />
      </div>
    </section>
  );
}
