import Image from "next/image";
import type { JogoGacha } from "@/lib/gacha";
import { urlCapa } from "@/lib/jogos";

// Emblema de reserva: sigla e cor próprias, usado quando não há capa
const EMBLEMA: Record<JogoGacha, { sigla: string; cores: string }> = {
  GENSHIN: { sigla: "GI", cores: "from-amber-400 to-orange-600" },
  HSR: { sigla: "HSR", cores: "from-violet-400 to-indigo-700" },
  ZZZ: { sigla: "ZZZ", cores: "from-cyan-300 to-sky-600" },
  WUWA: { sigla: "WW", cores: "from-teal-300 to-emerald-700" },
  ENDFIELD: { sigla: "EF", cores: "from-yellow-300 to-stone-700" },
  SILVERPALACE: { sigla: "SP", cores: "from-slate-300 to-indigo-700" },
};

const TAMANHOS = {
  mini: {
    caixa: "size-7",
    raio: "rounded-lg",
    texto: "text-[9px]",
    pixels: "28px",
  },
  pequeno: {
    caixa: "h-10 w-10",
    raio: "rounded-xl",
    texto: "text-xs",
    pixels: "40px",
  },
  grande: {
    caixa: "h-14 w-14",
    raio: "rounded-xl",
    texto: "text-sm",
    pixels: "56px",
  },
} as const;

export function IconeDoJogo({
  jogo,
  capaId,
  tamanho = "pequeno",
}: {
  jogo: JogoGacha;
  capaId: string | null;
  tamanho?: keyof typeof TAMANHOS;
}) {
  const medidas = TAMANHOS[tamanho];

  // O nome do jogo já aparece em texto ao lado, então o ícone é decorativo
  if (capaId) {
    return (
      <span
        className={`relative block shrink-0 overflow-hidden bg-cartao-2 ${medidas.raio} ${medidas.caixa}`}
      >
        <Image
          src={urlCapa(capaId)}
          alt=""
          fill
          sizes={medidas.pixels}
          className="object-cover object-top"
        />
      </span>
    );
  }

  const emblema = EMBLEMA[jogo];
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center bg-linear-to-br font-display font-bold text-white ${medidas.raio} ${medidas.caixa} ${medidas.texto} ${emblema.cores}`}
    >
      {emblema.sigla}
    </span>
  );
}
