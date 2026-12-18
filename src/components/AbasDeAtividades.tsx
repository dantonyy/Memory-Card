"use client";

import { useState, type ReactNode } from "react";

// "Atividades" e "Publicações" no mesmo bloco do perfil. Os dois conteúdos
// chegam prontos do servidor; aqui só se escolhe qual aparece.
export function AbasDeAtividades({
  abas,
  inicial,
}: {
  abas: { chave: string; rotulo: string; conteudo: ReactNode }[];
  // Qual abre primeiro (ex.: a que tem conteúdo)
  inicial?: string;
}) {
  const [ativa, setAtiva] = useState(inicial ?? abas[0]?.chave);

  return (
    <section className="flex flex-col gap-3">
      {/* Com quatro abas não cabe no celular: a fila rola para o lado */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {abas.map((aba) => (
          <button
            key={aba.chave}
            type="button"
            aria-pressed={ativa === aba.chave}
            onClick={() => setAtiva(aba.chave)}
            className={`flex min-h-11 shrink-0 items-center rounded-full px-[15px] text-[13px] font-semibold whitespace-nowrap md:min-h-[34px] ${
              ativa === aba.chave
                ? "bg-texto text-fundo"
                : "vidro border border-luz text-texto"
            }`}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>
      {abas.map((aba) => (
        <div
          key={aba.chave}
          hidden={ativa !== aba.chave}
          className="flex flex-col gap-3"
        >
          {aba.conteudo}
        </div>
      ))}
    </section>
  );
}
