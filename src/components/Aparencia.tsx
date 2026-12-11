"use client";

import { useTranslations } from "next-intl";
import { EscolherCorDoSite } from "./EscolherCorDoSite";
import { SeletorIdioma } from "./SeletorIdioma";
import { ToggleTema } from "./ToggleTema";

// Seção "Aparência" de Configurações: tema visual, cor (claro/escuro) e idioma.
// Funciona logada ou não (sem login, vale só neste aparelho).
export function Aparencia() {
  const t = useTranslations("Configuracoes");

  return (
    <section aria-labelledby="aparencia-titulo" className="flex flex-col gap-4">
      <h2 id="aparencia-titulo" className="font-display text-2xl font-semibold">
        {t("aparencia")}
      </h2>

      {/* Tema visual. Hoje só existe o Pixel Art; outros entram nesta lista depois */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">{t("tema")}</span>

        <div className="flex items-center gap-4 rounded-cartao border-2 border-primaria bg-cartao p-4 shadow-suave">
          {/* Miniatura: as quatro cores do tema em quadrados pixel */}
          <div
            aria-hidden="true"
            className="caixa-pixel grid size-12 shrink-0 grid-cols-2 overflow-hidden"
          >
            <span className="bg-primaria" />
            <span className="bg-destaque" />
            <span className="bg-amarelo" />
            <span className="bg-menta" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="font-display text-xl leading-none">
              {t("temaPixel")}
            </p>
            <p className="mt-1 text-sm text-texto-suave">
              {t("temaPixelDescricao")}
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-primaria px-3 py-1 text-xs font-bold text-sobre-primaria">
            {t("emUso")}
          </span>
        </div>

        <p className="text-xs text-texto-suave">{t("maisTemas")}</p>
      </div>

      {/* Cor de destaque do site */}
      <EscolherCorDoSite />

      {/* Claro ou escuro */}
      <div className="flex items-center justify-between gap-3 rounded-cartao bg-cartao-2 p-4">
        <span className="text-sm font-semibold">{t("cor")}</span>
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
