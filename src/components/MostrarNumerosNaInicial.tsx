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
    <section className="flex items-center justify-between gap-4 rounded-cartao bg-cartao p-4 md:p-6">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="mostrar-numeros" className="font-semibold">
          {t("mostrarNaInicial")}
        </h2>
        <p className="text-sm text-texto-suave">
          {ligado ? t("mostrarSim") : t("mostrarNao")}
        </p>
        {erro && (
          <p role="alert" className="text-xs font-semibold text-destaque">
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
          className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${
            ligado ? "justify-end bg-primaria" : "justify-start bg-borda"
          }`}
        >
          <span className="size-5 rounded-full bg-white shadow" />
        </span>
      </button>
    </section>
  );
}
