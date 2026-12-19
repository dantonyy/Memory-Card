"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import type { IconeParaEscolher } from "@/lib/acoes-icones";
import { Botao } from "./ui/Botao";
import { Chip } from "./ui/Chip";
import { classeCampo } from "./ui/estilos";

// Classes completas (o Tailwind só enxerga texto escrito por inteiro)
const COR_DA_RARIDADE: Record<number, string> = {
  5: "bg-amarelo/15 ring-amarelo",
  4: "bg-primaria/15 ring-primaria-clara",
};
const COR_PADRAO = "bg-white/[.06] ring-white/15";

// Botão "Ícones" que abre uma grade com os personagens, armas etc. do jogo.
// Escolher um ícone coloca o marcador no texto, onde está o cursor.
// Jogo sem ícones: não aparece nada.
export function SeletorDeIcones({
  icones,
  inserir,
  lateral,
}: {
  icones: IconeParaEscolher[];
  inserir: (icone: IconeParaEscolher) => void;
  // Fica à direita do botão (ex.: o contador de caracteres), mesmo sem ícones
  lateral?: React.ReactNode;
}) {
  const t = useTranslations("Comunidade");
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");

  if (icones.length === 0) {
    return lateral ? <div className="flex justify-end">{lateral}</div> : null;
  }

  const ORDEM = ["Character", "Weapon", "Achievement", "Icon", "Logo"];
  const tipos = [...new Set(icones.map((i) => i.kind))].sort(
    (a, b) =>
      (ORDEM.indexOf(a) === -1 ? 99 : ORDEM.indexOf(a)) -
      (ORDEM.indexOf(b) === -1 ? 99 : ORDEM.indexOf(b)),
  );
  const NOMES: Record<string, string> = {
    Character: t("iconesPersonagem"),
    Weapon: t("iconesArma"),
    Achievement: t("iconesConquistas"),
    Icon: t("iconesDoJogoTipo"),
    Logo: t("iconesLogos"),
  };
  const nomeDoTipo = (valor: string) => NOMES[valor] ?? valor;
  // Trocou de jogo e o tipo escolhido não existe nele: volta para "Todos"
  const tipoAtual = tipos.includes(tipo) ? tipo : "";

  const termo = busca.trim().toLowerCase();
  const visiveis = icones.filter(
    (i) =>
      (tipoAtual === "" || i.kind === tipoAtual) &&
      (termo === "" || i.name.toLowerCase().includes(termo)),
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <Botao
          tamanho="compacto"
          aria-expanded={aberto}
          onClick={() => setAberto(!aberto)}
        >
          {t("icones")}
        </Botao>
        {lateral}
      </div>

      {aberto && (
        <div className="flex flex-col gap-3 rounded-[14px] border border-luz bg-white/5 p-4">
          <div className="flex flex-wrap items-center gap-2">
            {tipos.length > 1 && (
              <>
                <Chip selecionado={tipoAtual === ""} onClick={() => setTipo("")}>
                  {t("iconesTodos")}
                </Chip>
                {tipos.map((valor) => (
                  <Chip
                    key={valor}
                    selecionado={tipoAtual === valor}
                    onClick={() => setTipo(valor)}
                  >
                    {nomeDoTipo(valor)}
                  </Chip>
                ))}
              </>
            )}
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              // Enter na busca não publica o texto sem querer
              onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
              }}
              autoComplete="off"
              aria-label={t("iconesBuscar")}
              placeholder={t("iconesBuscar")}
              className={`min-w-40 flex-1 ${classeCampo}`}
            />
          </div>

          {visiveis.length === 0 ? (
            <p className="text-sm text-texto-suave">{t("iconesNenhum")}</p>
          ) : (
            <ul
              aria-label={t("iconesLista")}
              className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4 md:grid-cols-6"
            >
              {visiveis.map((icone) => (
                <li key={icone.id}>
                  <button
                    type="button"
                    onClick={() => inserir(icone)}
                    className="flex w-full flex-col items-center gap-1 rounded-controle p-1.5 hover:bg-white/10"
                  >
                    <span
                      className={`flex h-16 w-16 items-center justify-center overflow-hidden rounded-controle ring-2 ${
                        COR_DA_RARIDADE[icone.rarity ?? 0] ?? COR_PADRAO
                      }`}
                    >
                      <Image
                        src={icone.imageUrl}
                        alt=""
                        width={64}
                        height={64}
                        className="h-16 w-16 object-contain"
                      />
                    </span>
                    <span className="line-clamp-2 text-center text-xs leading-tight">
                      {icone.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
