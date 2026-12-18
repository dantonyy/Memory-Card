import { useId } from "react";

// Marca do GAMEmora (guia de marca Aurora): cartão de memória com o canto superior
// direito quebrado, três contatos vazados, ponta de balão e um "G" recortado.
// O G está em curvas (Red Hat Display Black Italic), então não depende de fonte.
// Abaixo de 30 px a ponta do balão some (versão pequena). Mínimo: 16 px de largura.
// "cor": degradê da marca (padrão), "branco" (fundos escuros e fotos) ou "escuro"
// (fundos claros). Área de respeito: a largura de um contato (10/100 do símbolo)
// em volta; quem usa o logo deixa essa margem.
const CARTAO_COM_PONTA = "M16 4H70L96 30V88a12 12 0 0 1-12 12H48L24 124L28 100H16a12 12 0 0 1-12-12V16a12 12 0 0 1 12-12Z";
const CARTAO_SEM_PONTA = "M16 4H70L96 30V88a12 12 0 0 1-12 12H16a12 12 0 0 1-12-12V16a12 12 0 0 1 12-12Z";
const CONTATOS = "M24 19H24A5 5 0 0 1 29 24V35A5 5 0 0 1 24 40H24A5 5 0 0 1 19 35V24A5 5 0 0 1 24 19Z M39 19H39A5 5 0 0 1 44 24V35A5 5 0 0 1 39 40H39A5 5 0 0 1 34 35V24A5 5 0 0 1 39 19Z M54 19H54A5 5 0 0 1 59 24V35A5 5 0 0 1 54 40H54A5 5 0 0 1 49 35V24A5 5 0 0 1 54 19Z";
const LETRA_G =
  "M48.42 90.9Q43.82 90.9 39.91 89.36Q36.01 87.82 33.13 85.04Q30.25 82.26 28.65 78.48Q27.05 74.7 27.05 70.29Q27.05 65.1 29.06 60.46Q31.08 55.82 34.66 52.27Q38.25 48.72 42.89 46.7Q47.53 44.69 52.71 44.69Q58.6 44.69 63.53 47.25Q68.46 49.81 71.14 54.16L62.7 61.2Q61.03 58.13 58.18 56.46Q55.34 54.8 51.82 54.8Q49 54.8 46.54 55.95Q44.07 57.1 42.18 59.12Q40.3 61.14 39.24 63.82Q38.18 66.51 38.18 69.58Q38.18 72.85 39.62 75.41Q41.06 77.97 43.62 79.44Q46.18 80.91 49.51 80.91Q52.01 80.91 54.18 79.98Q56.36 79.06 57.96 77.42Q59.56 75.79 60.33 73.62H48.36L50.41 64.14H73.7L72.81 69.01Q71.66 75.41 68.14 80.37Q64.62 85.33 59.53 88.11Q54.44 90.9 48.42 90.9Z";

type Props = {
  // Largura em px; a altura acompanha a proporção do símbolo
  tamanho?: number;
  cor?: "degrade" | "branco" | "escuro";
  className?: string;
};

export function Logo({ tamanho = 34, cor = "degrade", className = "" }: Props) {
  const idBruto = useId();
  const id = `logo-${idBruto.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const pequeno = tamanho < 30;
  const altura = pequeno ? 104 : 126;
  const preenchimento =
    cor === "branco" ? "#F4F1FF" : cor === "escuro" ? "#0A0916" : `url(#${id})`;

  return (
    <svg
      width={tamanho}
      height={(tamanho * altura) / 100}
      viewBox={`0 0 100 ${altura}`}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {cor === "degrade" && (
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8E5BFF" />
            <stop offset=".55" stopColor="#C026D3" />
            <stop offset="1" stopColor="#FF3D8B" />
          </linearGradient>
        </defs>
      )}
      <path
        fill={preenchimento}
        fillRule="evenodd"
        d={`${pequeno ? CARTAO_SEM_PONTA : CARTAO_COM_PONTA} ${CONTATOS} ${LETRA_G}`}
      />
    </svg>
  );
}

// Nome da marca: GAME em maiúsculas e negrito, "mora" mais leve (Red Hat Display
// itálico). Não troque a fonte do nome.
export function NomeDaMarca({ className = "" }: { className?: string }) {
  return (
    <span className={`font-marca italic ${className}`}>
      <span className="font-black">GAME</span>
      <span className="font-medium">mora</span>
    </span>
  );
}
