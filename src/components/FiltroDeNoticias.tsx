"use client";

import { useState, type ReactNode } from "react";
import { ListaComVerMais } from "./ListaComVerMais";

// Botões de filtro por fonte. Os cartões já chegam prontos do servidor
export function FiltroDeNoticias({
  itens,
  fontes,
  rotuloTodas,
  vazio,
  rotuloVerMais,
}: {
  itens: { id: number; fonte: string; conteudo: ReactNode }[];
  fontes: { id: string; nome: string }[];
  rotuloTodas: string;
  vazio: string;
  rotuloVerMais: string;
}) {
  const [filtro, setFiltro] = useState("todas");
  const visiveis =
    filtro === "todas" ? itens : itens.filter((item) => item.fonte === filtro);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {[{ id: "todas", nome: rotuloTodas }, ...fontes].map((fonte) => (
          <button
            key={fonte.id}
            type="button"
            aria-pressed={filtro === fonte.id}
            onClick={() => setFiltro(fonte.id)}
            className={`h-11 rounded-full px-4 text-sm font-semibold ${
              filtro === fonte.id
                ? "bg-primaria text-sobre-primaria"
                : "border border-borda text-texto"
            }`}
          >
            {fonte.nome}
          </button>
        ))}
      </div>

      {visiveis.length > 0 ? (
        // A key recomeça a contagem do "Ver mais" ao trocar de filtro
        <ListaComVerMais
          key={filtro}
          itens={visiveis}
          rotuloVerMais={rotuloVerMais}
          // 1 coluna no celular, 2 e 3 em telas maiores; 12 fecha as fileiras
          classe="grid gap-3 md:grid-cols-2 xl:grid-cols-3"
          porVez={12}
        />
      ) : (
        <p className="rounded-2xl bg-cartao p-4 text-sm text-texto-suave">
          {vazio}
        </p>
      )}
    </div>
  );
}
