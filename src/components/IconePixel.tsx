import type { ReactNode } from "react";

// Ícones de linha do visual atual. O nome "IconePixel" ficou para não mudar os
// componentes que o usam; a versão em pixel volta quando existir o tema pixel.
const DESENHOS = {
  sol: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  lua: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  inicio: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  jogos: (
    <>
      <rect x="2.5" y="7" width="19" height="11" rx="5.5" />
      <path d="M8 10.5v4M6 12.500h4M15.500 11.500h.01M18 13.500h.01" />
    </>
  ),
  biblioteca: <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z" />,
  perfil: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.300 1.900 7.500 5.500" />
    </>
  ),
  busca: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.500 4.500" />
    </>
  ),
  sino: (
    <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4" />
  ),
  estrela: (
    <path
      fill="currentColor"
      d="m12 3.500 2.600 5.300 5.900.9-4.200 4.100 1 5.800-5.300-2.800-5.300 2.800 1-5.800-4.200-4.100 5.900-.9z"
    />
  ),
  coracao: (
    <path
      fill="currentColor"
      d="M12 20s-7.500-4.600-7.500-10.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 7.500 2.800C19.500 15.400 12 20 12 20z"
    />
  ),
  proximo: <path d="m9 6 6 6-6 6" />,
  comunidade: (
    <path d="M21 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.6A8 8 0 1 1 21 11.5z" />
  ),
  noticias: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2.500" />
      <path d="M8 9h8M8 13h8M8 16.500h4" />
    </>
  ),
  mais: <path d="M12 5v14M5 12h14" />,
  trofeu: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3" />
      <path d="M12 13v4M8.500 20h7M10 17h4" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type NomeIcone = keyof typeof DESENHOS;

type Props = {
  nome: NomeIcone;
  tamanho?: number;
  className?: string;
};

export function IconePixel({ nome, tamanho = 24, className }: Props) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {DESENHOS[nome]}
    </svg>
  );
}
