"use client";

import { useState, type ReactNode } from "react";
import { TAGS_DE_POSTAGEM } from "@/lib/postagens";
import { ListaComVerMais } from "./ListaComVerMais";

// Os cartões já chegam desenhados; aqui só escondemos os de outra tag
export function FiltroPorTag({
  itens,
  rotulos,
  vazio,
  rotuloVerMais,
}: {
  itens: {
    id: number;
    tag: string | null;
    pontos: number;
    conteudo: ReactNode;
  }[];
  // Chaves: "TUDO", cada tag, "RECENTES" e "POPULARES"
  rotulos: Record<string, string>;
  vazio: string;
  rotuloVerMais: string;
}) {
  const [filtro, setFiltro] = useState("TUDO");
  const [populares, setPopulares] = useState(false);
  const filtrados =
    filtro === "TUDO" ? itens : itens.filter((item) => item.tag === filtro);
  // A lista já chega das mais novas para as mais velhas
  const visiveis = populares
    ? [...filtrados].sort((a, b) => b.pontos - a.pontos)
    : filtrados;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {["TUDO", ...TAGS_DE_POSTAGEM].map((valor) => (
          <button
            key={valor}
            type="button"
            aria-pressed={filtro === valor}
            onClick={() => setFiltro(valor)}
            className={`h-11 rounded-full px-4 text-sm font-semibold ${
              filtro === valor
                ? "bg-primaria text-sobre-primaria"
                : "border border-borda text-texto"
            }`}
          >
            {rotulos[valor]}
          </button>
        ))}
      </div>

      <div className="flex gap-4 text-sm font-bold">
        {[false, true].map((valor) => (
          <button
            key={String(valor)}
            type="button"
            aria-pressed={populares === valor}
            onClick={() => setPopulares(valor)}
            className={`min-h-11 border-b-2 ${
              populares === valor
                ? "border-primaria text-texto"
                : "border-transparent text-texto-suave"
            }`}
          >
            {rotulos[valor ? "POPULARES" : "RECENTES"]}
          </button>
        ))}
      </div>

      {visiveis.length > 0 ? (
        // A key recomeça a contagem do "Ver mais" ao trocar de filtro
        <ListaComVerMais
          key={`${filtro}-${populares}`}
          itens={visiveis}
          rotuloVerMais={rotuloVerMais}
        />
      ) : (
        <p className="rounded-2xl bg-cartao p-4 text-sm text-texto-suave">
          {vazio}
        </p>
      )}
    </div>
  );
}
