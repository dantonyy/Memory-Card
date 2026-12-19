"use client";

import { useTranslations } from "next-intl";
import { Botao, classesDoBotao } from "@/components/ui/Botao";
import { Link } from "@/i18n/navigation";

// Erro inesperado numa página: texto simples e um botão para tentar de novo
export default function Erro({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("Erro");

  return (
    <main className="pagina mx-auto w-full max-w-[440px] md:mt-8">
      <div className="vidro flex flex-col items-center gap-3 rounded-[20px] border border-perigo/40 p-6 text-center md:p-8">
        <h1 className="font-display text-2xl">{t("titulo")}</h1>
        <p className="text-sm text-perigo">{t("texto")}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Botao variante="primario" onClick={() => reset()}>
            {t("tentar")}
          </Botao>
          <Link href="/" className={classesDoBotao()}>
            {t("inicio")}
          </Link>
        </div>
      </div>
    </main>
  );
}
