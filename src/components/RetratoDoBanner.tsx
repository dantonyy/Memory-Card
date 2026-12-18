"use client";

import Image from "next/image";
import { useState } from "react";

const CDN_ENKA = "https://enka.network";
const CDN_HSR = "https://cdn.jsdelivr.net/gh/Mar-7th/StarRailRes@master/image/character_preview";

// Arte de busto do personagem (fundo transparente, cabeça no topo), a partir do ícone que
// já temos no catálogo:
// - Genshin: /ui/UI_AvatarIcon_<Nome>.png  ->  /ui/UI_Gacha_AvatarImg_<Nome>.png (Enka): arte
//   larga com efeitos, que recebe zoom no rosto e se mistura bem com a vizinha
// - Honkai: o id do personagem está no caminho do ícone; a arte vem do StarRailRes
function arteDeBusto(jogo: string, iconPath: string | null): string | null {
  if (!iconPath || iconPath.startsWith("https://")) return null;
  if (jogo === "HSR") {
    const id = /\/(\d+)\.png$/.exec(iconPath)?.[1];
    return id ? `${CDN_HSR}/${id}.png` : null;
  }
  if (jogo === "GENSHIN" && iconPath.includes("UI_AvatarIcon_")) {
    return `${CDN_ENKA}${iconPath.replace("UI_AvatarIcon_", "UI_Gacha_AvatarImg_")}`;
  }
  return null;
}

// Arte do personagem como fundo do cartão. Se a arte não carregar, usa o ícone do rosto
// e, sem ele, a inicial do nome.
export function RetratoDoBanner({
  jogo,
  nome,
  iconPath,
}: {
  jogo: string;
  nome: string;
  iconPath: string | null;
}) {
  const busto = arteDeBusto(jogo, iconPath);
  const [falhou, setFalhou] = useState(false);
  const usaBusto = Boolean(busto) && !falhou;
  const origem = usaBusto
    ? busto
    : iconPath
      ? iconPath.startsWith("https://")
        ? iconPath
        : `${CDN_ENKA}${iconPath}`
      : null;

  return (
    // Uma fatia da arte: várias ficam lado a lado e o grupo esmaece para a esquerda
    // (ver BannersNoAr), então o fundo de cada arte se mistura ao cartão.
    <span className="relative block h-full min-w-0 flex-1 overflow-hidden" title={nome}>
      {origem ? (
        // Zoom ao passar o mouse no cartão (o grupo é o link do cartão)
        <span className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
        <Image
          src={origem}
          alt={nome}
          fill
          // A arte do Genshin é larga (2048px) e recebe zoom: pede uma versão grande
          sizes={usaBusto && jogo === "GENSHIN" ? "700px" : "224px"}
          quality={90}
          onError={() => setFalhou(true)}
          style={
            usaBusto && jogo === "GENSHIN"
              ? { transform: "scale(1.6)", transformOrigin: "50% 25%" }
              : undefined
          }
          className={
            usaBusto
              ? jogo === "GENSHIN"
                ? "object-cover object-[50%_25%]"
                : "object-cover object-top"
              : "object-contain object-bottom"
          }
        />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="flex h-full items-end justify-center pb-3 font-display text-3xl font-black italic"
        >
          {nome.trim().charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}
