"use client";

import { useState, type ReactNode } from "react";

// Duas ou mais listas no mesmo cartão, trocadas por botões.
export function AbasLaterais({
  abas,
}: {
  abas: { rotulo: string; conteudo: ReactNode }[];
}) {
  const [ativa, setAtiva] = useState(0);

  return (
    <section className="rounded-cartao bg-cartao p-3.5">
      <div className="flex flex-wrap gap-2">
        {abas.map((aba, indice) => (
          <button
            key={aba.rotulo}
            type="button"
            aria-pressed={indice === ativa}
            onClick={() => setAtiva(indice)}
            className={`h-11 rounded-full px-4 text-sm font-semibold ${
              indice === ativa
                ? "bg-primaria text-sobre-primaria"
                : "border border-borda text-texto"
            }`}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>
      <div className="mt-3">{abas[ativa].conteudo}</div>
    </section>
  );
}
