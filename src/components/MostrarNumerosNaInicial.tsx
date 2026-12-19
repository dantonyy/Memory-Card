"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { definirNumerosNaInicial } from "@/lib/acoes-admin";

export function MostrarNumerosNaInicial({ visivel }: { visivel: boolean }) {
  const t = useTranslations("Admin");
  const router = useRouter();
  const [ligado, setLigado] = useState(visivel);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  function alternar() {
    const novo = !ligado;
    setErro(false);
    // Muda na hora; se o servidor recusar, volta
    setLigado(novo);
    iniciar(async () => {
      const resultado = await definirNumerosNaInicial(novo);
      if (resultado.ok) {
        router.refresh();
      } else {
        setLigado(!novo);
        setErro(true);
      }
    });
  }

  return (
    <section className="flex items-center justify-between gap-4 vidro rounded-[20px] border border-luz p-4 md:p-5">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="mostrar-numeros" className="font-semibold">
          {t("mostrarNaInicial")}
        </h2>
        <p className="text-sm text-texto-suave">
          {ligado ? t("mostrarSim") : t("mostrarNao")}
        </p>
        {erro && (
          <p role="alert" className="text-xs font-semibold text-perigo">
            {t("erroCargo")}
          </p>
        )}
      </div>
      {/* Interruptor liga/desliga */}
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-labelledby="mostrar-numeros"
        onClick={alternar}
        disabled={pendente}
        className="flex min-h-11 shrink-0 items-center disabled:opacity-60"
      >
        <span
          className={`flex h-[26px] w-[46px] items-center rounded-full p-[3px] transition-colors ${
            ligado
              ? "justify-end bg-linear-to-r from-[#7B3CFF] to-[#B04BFF]"
              : "justify-start bg-white/[.14]"
          }`}
        >
          <span className="size-5 rounded-full bg-white shadow" />
        </span>
      </button>
    </section>
  );
}
