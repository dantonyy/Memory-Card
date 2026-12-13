import type { ChaveDaConquista } from "@/lib/conquistas";

// Desenho de cada conquista (traços simples numa grade de 24 x 24)
const DESENHOS: Record<ChaveDaConquista, string> = {
  colecionador: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  explorador: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z",
  maratonista: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  devoto:
    "M12 20s-8-4.5-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.500C20 15.500 12 20 12 20z",
  platinador:
    "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8",
  critico: "M12 4l2.400 5 5.600.7-4 3.900 1 5.400-5-2.700-5 2.700 1-5.400-4-3.900 5.600-.7z",
  popular:
    "M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 15a5 5 0 0 1 3 5",
  vitrine: "M3 5h18v14H3zM7 15l3-4 3 3 2-2 3 3",
  conectado:
    "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
};

// Cor pelo nível: apagado, bronze, prata, ouro
const CORES = [
  "bg-cartao-2 text-texto-suave opacity-60",
  "bg-[#c8804a] text-[#2a1208]",
  "bg-[#cfd3de] text-[#1f2230]",
  "bg-[#ffc857] text-[#2e2104]",
];

export function Emblema({
  chave,
  nivel,
  niveis,
  pequeno = false,
}: {
  chave: ChaveDaConquista;
  nivel: number;
  niveis: number;
  pequeno?: boolean;
}) {
  // Badge única alcançada é sempre dourada
  const cor = CORES[niveis === 1 && nivel === 1 ? 3 : nivel];

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-xl ${cor} ${
        pequeno ? "size-10" : "size-14"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={pequeno ? "size-5" : "size-7"}
      >
        <path d={DESENHOS[chave]} />
      </svg>
    </span>
  );
}
