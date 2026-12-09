"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  definirVisibilidadeDaConexao,
  type AlvoDeVisibilidade,
} from "@/lib/acoes-visibilidade";

export function InterruptorDeVisibilidade({
  alvo,
  rotulo,
  visivelInicial,
  textoVisivel,
  textoOculto,
  textoErro,
}: {
  alvo: AlvoDeVisibilidade;
  rotulo: string;
  visivelInicial: boolean;
  textoVisivel: string;
  textoOculto: string;
  textoErro: string;
}) {
  const router = useRouter();
  const [visivel, setVisivel] = useState(visivelInicial);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  function alternar() {
    const novo = !visivel;
    setErro(false);
    setVisivel(novo);
    iniciar(async () => {
      const resultado = await definirVisibilidadeDaConexao(alvo, novo);
      if (resultado.ok) {
        router.refresh();
      } else {
        // Não salvou: volta o interruptor ao estado anterior
        setVisivel(!novo);
        setErro(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={visivel}
        onClick={alternar}
        disabled={pendente}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-cartao-2 px-3 py-2 text-left disabled:opacity-60"
      >
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-semibold">{rotulo}</span>
          <span className="text-xs text-texto-suave">
            {visivel ? textoVisivel : textoOculto}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
            visivel ? "bg-primaria" : "bg-cartao"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white transition-transform ${
              visivel ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </span>
      </button>

      {erro && (
        <p role="alert" className="text-xs font-semibold text-destaque">
          {textoErro}
        </p>
      )}
    </div>
  );
}
