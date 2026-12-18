import type { ReactNode } from "react";
import type { ChaveDaConquista } from "@/lib/conquistas";

// Cores das ilustrações: são da própria arte e não mudam com o tema do site
const CLARO = "#FFF7EF";
const TRACO = "#2A1E2E";
const OURO = "#FFC857";
const LARANJA = "#FF8A5C";
const MENTA = "#4FD8C4";

const contorno = {
  stroke: TRACO,
  strokeWidth: 2.5,
  strokeLinejoin: "round",
} as const;

const ALGARISMOS = ["", "I", "II", "III"];

// Fundo e desenho de cada badge (numa grade de 100 x 108)
const ARTES: Record<ChaveDaConquista, { fundo: string; desenho: ReactNode }> = {
  viciado: {
    fundo: "#5B2E91",
    desenho: (
      <>
        <g {...contorno}>
          <circle cx="50" cy="46" r="21" fill="#FF85AE" />
          <path d="M29 46a21 21 0 0 0 42 0z" fill={CLARO} />
          <path d="M36 66h28l5 9H31z" fill={OURO} />
        </g>
        <path d="M50 29l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill={OURO} />
      </>
    ),
  },
  arquivista: {
    fundo: "#6E5A45",
    desenho: (
      <g {...contorno}>
        <path d="M27 36h46v10H27z" fill={OURO} />
        <path d="M31 46h38v28H31z" fill={CLARO} />
        <path d="M42 53h16v7H42z" fill={MENTA} />
        <path d="M36 27h28v9H36z" fill={LARANJA} />
      </g>
    ),
  },
  sortudo: {
    fundo: "#23855A",
    desenho: (
      <>
        <path d="M50 52q2 14 12 22" fill="none" stroke={TRACO} strokeWidth="4" />
        <g {...contorno} fill="#8EE06B">
          <circle cx="41" cy="40" r="11" />
          <circle cx="59" cy="40" r="11" />
          <circle cx="41" cy="58" r="11" />
          <circle cx="59" cy="58" r="11" />
        </g>
        <circle cx="50" cy="49" r="5" fill={OURO} />
      </>
    ),
  },
  persistente: {
    fundo: "#8B2F3A",
    desenho: (
      <>
        <g {...contorno}>
          <path d="M22 74 44 38l11 16 7-9 16 29z" fill={CLARO} />
          <path d="M44 38V24h16l-5 6 5 6H44" fill={OURO} />
        </g>
        <path d="M44 38l7 11-7-3-6 3z" fill={LARANJA} />
      </>
    ),
  },
  colecionador: {
    fundo: "#7A5AE0",
    desenho: (
      <>
        <g {...contorno}>
          <path d="M26 34h24l6 6v28H26z" fill={MENTA} transform="rotate(-12 41 51)" />
          <path d="M38 30h24l8 8v36H38z" fill={CLARO} />
        </g>
        <path d="M44 36h4v10h-4zM51 36h4v10h-4zM58 39h4v7h-4z" fill={OURO} />
        <rect x="44" y="55" width="20" height="12" rx="3" fill={LARANJA} />
      </>
    ),
  },
  explorador: {
    fundo: "#1F8A7A",
    desenho: (
      <>
        <circle cx="50" cy="50" r="23" fill={CLARO} stroke={TRACO} strokeWidth="3" />
        <path d="M62 38 55 55 45 45z" fill="#FF6B4A" />
        <path d="M38 62l7-17 10 10z" fill={TRACO} />
        <circle cx="50" cy="50" r="3" fill={OURO} />
      </>
    ),
  },
  maratonista: {
    fundo: "#D9653B",
    desenho: (
      <>
        <g {...contorno}>
          <path d="M37 31h26c0 10-8 14-8 19s8 9 8 19H37c0-10 8-14 8-19s-8-9-8-19z" fill={CLARO} />
          <path d="M33 27h34v5H33zM33 68h34v5H33z" fill={OURO} />
        </g>
        <path d="M41 39h18c-2 4-7 6-9 9-2-3-7-5-9-9zM41 66c1-6 6-8 9-11 3 3 8 5 9 11z" fill={LARANJA} />
      </>
    ),
  },
  devoto: {
    fundo: "#C2416B",
    desenho: (
      <>
        <path
          d="M50 73S27 60 27 43a12 12 0 0 1 23-6 12 12 0 0 1 23 6c0 17-23 30-23 30z"
          fill={CLARO}
          stroke={TRACO}
          strokeWidth="3"
        />
        <path
          d="M50 62c-7 0-10-5-9-10 1-4 4-5 4-9 4 2 5 5 5 7 2-2 2-4 2-6 5 4 8 8 7 12-1 4-4 6-9 6z"
          fill={LARANJA}
        />
      </>
    ),
  },
  platinador: {
    fundo: "#3D5A99",
    desenho: (
      <>
        <g {...contorno}>
          <path d="M37 35H28c0 10 5 15 13 15M63 35h9c0 10-5 15-13 15" fill="none" stroke={OURO} strokeWidth="4" />
          <path d="M36 29h28v15c0 10-6 16-14 16s-14-6-14-16z" fill={OURO} />
          <path d="M46 60h8v7h-8zM38 67h24v7H38z" fill={OURO} />
        </g>
        <path d="M50 35l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill={CLARO} />
      </>
    ),
  },
  critico: {
    fundo: "#8A6A1F",
    desenho: (
      <>
        <path d="M27 32h46v31H52L40 74V63H27z" fill={CLARO} stroke={TRACO} strokeWidth="3" strokeLinejoin="round" />
        <path
          d="M50 37l3.5 7 7.5 1-5.5 5.5 1.5 8-7-4-7 4 1.5-8-5.5-5.5 7.5-1z"
          fill={OURO}
          stroke={TRACO}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  popular: {
    fundo: "#2F7FB8",
    desenho: (
      <g stroke={TRACO} strokeWidth="2.5">
        <circle cx="34" cy="45" r="7" fill={MENTA} />
        <path d="M23 70c0-18 22-18 22 0z" fill={MENTA} />
        <circle cx="66" cy="45" r="7" fill="#FF85AE" />
        <path d="M55 70c0-18 22-18 22 0z" fill="#FF85AE" />
        <circle cx="50" cy="41" r="10" fill={CLARO} />
        <path d="M34 74c0-28 32-28 32 0z" fill={CLARO} />
      </g>
    ),
  },
  vitrine: {
    fundo: "#6B4A8F",
    desenho: (
      <>
        <g {...contorno}>
          <path d="M26 31h48v38H26z" fill={OURO} />
          <path d="M32 37h36v26H32z" fill="#8FD3F4" />
          <path d="M32 63l12-15 8 9 6-6 10 12z" fill="#2F8F6B" />
        </g>
        <circle cx="59" cy="44" r="4" fill={CLARO} />
      </>
    ),
  },
  conectado: {
    fundo: "#2E6B4F",
    desenho: (
      <>
        <path d="M36 64 64 36" stroke={OURO} strokeWidth="5" />
        <g fill={CLARO} stroke={TRACO} strokeWidth="3">
          <circle cx="35" cy="65" r="11" />
          <circle cx="65" cy="35" r="11" />
          <circle cx="37" cy="35" r="7" />
          <circle cx="63" cy="65" r="7" />
        </g>
        <path d="M41 39l18 22" stroke={CLARO} strokeWidth="3" />
      </>
    ),
  },
};

export function Emblema({
  chave,
  nivel,
  niveis,
  pequeno = false,
  grande = false,
}: {
  chave: ChaveDaConquista;
  nivel: number;
  niveis: number;
  pequeno?: boolean;
  grande?: boolean;
}) {
  const { fundo, desenho } = ARTES[chave];
  // Badge única não tem número; alcançada, ganha a borda dourada
  const numero = niveis > 1 ? ALGARISMOS[nivel] : "";
  const dourada = niveis > 1 ? nivel === 3 : nivel === 1;

  return (
    <svg
      viewBox="0 0 100 108"
      aria-hidden="true"
      className={`shrink-0 ${pequeno ? "size-12" : grande ? "size-20" : "size-16"} ${
        nivel === 0 ? "opacity-40 grayscale" : ""
      }`}
    >
      <path
        d="M50 3 91 26v48L50 97 9 74V26z"
        fill={fundo}
        stroke={dourada ? OURO : TRACO}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {niveis > 1 && nivel > 1 && (
        <path
          d="M50 11 84 30v40L50 89 16 70V30z"
          fill="none"
          stroke={CLARO}
          strokeOpacity="0.45"
          strokeWidth="2"
        />
      )}
      {desenho}
      {numero && (
        <>
          {/* No tamanho pequeno a plaquinha cresce, para o número continuar legível */}
          <rect
            x={pequeno ? 28 : 33}
            y={pequeno ? 76 : 82}
            width={pequeno ? 44 : 34}
            height={pequeno ? 30 : 22}
            rx="7"
            fill={TRACO}
            stroke={OURO}
            strokeWidth="2"
          />
          <text
            x="50"
            y={pequeno ? 99 : 98}
            textAnchor="middle"
            fontSize={pequeno ? 23 : 15}
            fontWeight="700"
            fontFamily="Georgia, serif"
            fill={OURO}
          >
            {numero}
          </text>
        </>
      )}
    </svg>
  );
}
