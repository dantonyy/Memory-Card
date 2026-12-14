"use client";

import { useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";

const FILTROS = [
  "tudo",
  "amigos",
  "comunidade",
  "avaliacoes",
  "noticias",
] as const;
type Filtro = (typeof FILTROS)[number];

type Props = {
  titulo: string;
  rotulos: Record<Filtro, string>;
  textosVazios: Record<Filtro, string>;
  rotuloVerTudo: string;
  rotuloVerNoticias: string;
  itens: {
    chave: string;
    amigos: boolean;
    comunidade: boolean;
    avaliacao: boolean;
    noticia: boolean;
    // Fica fora do "Tudo" e aparece só na própria aba
    soNaAba: boolean;
    conteudo: ReactNode;
  }[];
};

// Os itens já chegam desenhados pelo servidor; aqui no navegador só escondemos
// os que não passam no filtro (por isso não precisa consultar o banco de novo).
export function FiltroDoFeed({
  titulo,
  rotulos,
  textosVazios,
  rotuloVerTudo,
  rotuloVerNoticias,
  itens,
}: Props) {
  const [filtro, setFiltro] = useState<Filtro>("tudo");
  const visiveis = itens.filter(
    (item) =>
      ({
        tudo: !item.soNaAba,
        amigos: item.amigos,
        comunidade: item.comunidade,
        avaliacoes: item.avaliacao,
        noticias: item.noticia,
      })[filtro],
  );

  return (
    <>
      <h2 id="feed-titulo" className="font-display text-xl font-bold">
        {titulo}
      </h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {FILTROS.map((valor) => (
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

      {filtro === "comunidade" && (
        <Link
          href="/comunidade"
          className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-primaria-clara underline"
        >
          {rotuloVerTudo}
        </Link>
      )}

      {filtro === "noticias" && (
        <Link
          href="/noticias"
          className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-primaria-clara underline"
        >
          {rotuloVerNoticias}
        </Link>
      )}

      {visiveis.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-3">
          {visiveis.map((item) => (
            <li key={item.chave} className="rounded-cartao bg-cartao p-3.5">
              {item.conteudo}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-cartao bg-cartao p-5 text-sm text-texto-suave">
          {textosVazios[filtro]}
        </p>
      )}
    </>
  );
}
