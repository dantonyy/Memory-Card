"use client";

import { useId, useState, type ReactNode } from "react";
import { classesDoBotao } from "./ui/Botao";

// Cartão com um resumo e um botão que expande o conteúdo completo ali mesmo,
// sem trocar de página. O conteúdo já vem pronto do servidor; aqui só se mostra
// ou esconde.
export function HistoricoExpansivel({
  resumo,
  rotuloAbrir,
  rotuloFechar,
  children,
}: {
  resumo: ReactNode;
  rotuloAbrir: string;
  rotuloFechar: string;
  children: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const id = useId();

  return (
    <div className="flex flex-col gap-4">
      <div className="vidro flex flex-col gap-3 rounded-[20px] border border-luz p-4 md:p-[18px]">
        {resumo}
        <div>
          <button
            type="button"
            onClick={() => setAberto((valor) => !valor)}
            aria-expanded={aberto}
            aria-controls={id}
            className={classesDoBotao({ variante: "secundario" })}
          >
            {aberto ? rotuloFechar : rotuloAbrir}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={`transition-transform ${aberto ? "rotate-180" : ""}`}
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>
      <div id={id} hidden={!aberto}>
        {children}
      </div>
    </div>
  );
}
