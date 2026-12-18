"use client";

import { useTranslations } from "next-intl";
import { EscolherCorDoSite } from "./EscolherCorDoSite";

// Tema de cores do site, em Configurações > Personalização.
// Claro/escuro e idioma ficam no menu do avatar.
export function Aparencia() {
  const t = useTranslations("Configuracoes");

  return (
    <section aria-labelledby="aparencia-titulo" className="flex flex-col gap-4">
      <h2 id="aparencia-titulo" className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase">
        {t("aparencia")}
      </h2>

      <EscolherCorDoSite />
    </section>
  );
}
