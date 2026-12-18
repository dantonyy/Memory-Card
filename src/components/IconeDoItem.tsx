import Image from "next/image";

// Os ícones vêm da Enka.Network (no banco, só o caminho); os do Wuthering Waves vêm do
// encore.moe, e aí o banco guarda o endereço completo
const CDN_DE_ICONES = "https://enka.network";

// Classes completas (o Tailwind só enxerga texto escrito por inteiro)
const COR_DA_RARIDADE: Record<number, string> = {
  5: "bg-amber-400/15 ring-amber-400 text-amber-300",
  4: "bg-violet-400/15 ring-violet-400 text-violet-300",
  3: "bg-sky-400/15 ring-sky-400 text-sky-300",
};

const TAMANHOS = {
  pequeno: { caixa: "h-11 w-11", pixels: "44px" },
  medio: { caixa: "h-14 w-14", pixels: "56px" },
  grande: { caixa: "h-20 w-20", pixels: "80px" },
} as const;

export function IconeDoItem({
  nome,
  iconPath,
  raridade,
  tipo,
  tamanho = "pequeno",
}: {
  nome: string;
  iconPath: string | null;
  raridade: number;
  tipo: "Character" | "Weapon";
  tamanho?: keyof typeof TAMANHOS;
}) {
  const medidas = TAMANHOS[tamanho];
  const cor = COR_DA_RARIDADE[raridade] ?? COR_DA_RARIDADE[3];

  // O nome do item já aparece em texto ao lado, então a imagem é decorativa
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl ring-2 ${medidas.caixa} ${cor}`}
    >
      {iconPath ? (
        <Image
          src={
            iconPath.startsWith("https://")
              ? iconPath
              : `${CDN_DE_ICONES}${iconPath}`
          }
          alt=""
          fill
          sizes={medidas.pixels}
          className={
            tipo === "Character"
              ? "object-cover object-top"
              : "object-contain p-0.5"
          }
        />
      ) : (
        <span aria-hidden="true" className="font-display text-lg font-bold">
          {nome.trim().charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}
