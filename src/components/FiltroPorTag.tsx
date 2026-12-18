"use client";

import { useState, type ReactNode } from "react";
import { TAGS_DE_POSTAGEM } from "@/lib/postagens";
import { ListaComVerMais } from "./ListaComVerMais";

const classeChip =
  "flex min-h-11 items-center rounded-full px-[15px] text-[13px] font-semibold whitespace-nowrap md:min-h-[34px]";
const classeChipAtivo = "bg-texto text-fundo";
const classeChipComum = "vidro border border-luz text-texto";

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
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-2">
          {["TUDO", ...TAGS_DE_POSTAGEM].map((valor) => (
            <button
              key={valor}
              type="button"
              aria-pressed={filtro === valor}
              onClick={() => setFiltro(valor)}
              className={`${classeChip} ${filtro === valor ? classeChipAtivo : classeChipComum}`}
            >
              {rotulos[valor]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {[false, true].map((valor) => (
            <button
              key={String(valor)}
              type="button"
              aria-pressed={populares === valor}
              onClick={() => setPopulares(valor)}
              className={`${classeChip} ${populares === valor ? classeChipAtivo : classeChipComum}`}
            >
              {rotulos[valor ? "POPULARES" : "RECENTES"]}
            </button>
          ))}
        </div>
      </div>

      {visiveis.length > 0 ? (
        // A key recomeça a contagem do "Ver mais" ao trocar de filtro
        <ListaComVerMais
          key={`${filtro}-${populares}`}
          itens={visiveis}
          rotuloVerMais={rotuloVerMais}
          classeDoItem="vidro rounded-[22px] border border-luz p-4 md:p-5"
        />
      ) : (
        <p className="vidro rounded-[20px] border border-luz p-4 text-sm text-texto-suave">
          {vazio}
        </p>
      )}
    </div>
  );
}
