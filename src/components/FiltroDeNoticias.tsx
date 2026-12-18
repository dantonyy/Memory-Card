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
  classeDoItem,
}: {
  itens: { id: number; fonte: string; conteudo: ReactNode }[];
  fontes: { id: string; nome: string; icone?: string }[];
  rotuloTodas: string;
  vazio: string;
  rotuloVerMais: string;
  classeDoItem: string;
}) {
  const [filtro, setFiltro] = useState("todas");
  const visiveis =
    filtro === "todas" ? itens : itens.filter((item) => item.fonte === filtro);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {[{ id: "todas", nome: rotuloTodas }, ...fontes].map((fonte) => (
          <button
            key={fonte.id}
            type="button"
            aria-pressed={filtro === fonte.id}
            onClick={() => setFiltro(fonte.id)}
            className={`flex min-h-11 items-center gap-1.5 rounded-full px-[15px] text-[13px] font-semibold md:min-h-[34px] ${
              filtro === fonte.id
                ? "bg-texto text-fundo"
                : "vidro border border-luz text-texto"
            }`}
          >
            {fonte.icone && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={fonte.icone}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                className="size-5 shrink-0 rounded-md object-cover"
              />
            )}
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
          // 1 coluna no celular e 2 em telas maiores; 12 fecha as fileiras
          classe="grid gap-3.5 md:grid-cols-2"
          classeDoItem={classeDoItem}
          porVez={12}
        />
      ) : (
        <p className="vidro rounded-[20px] border border-luz p-4 text-sm text-texto-suave">
          {vazio}
        </p>
      )}
    </div>
  );
}
