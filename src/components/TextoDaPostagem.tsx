import Image from "next/image";
import { PADRAO_DE_ICONE } from "@/lib/postagens";
import { TextoComMencoes } from "./TextoComMencoes";

export type IconeDoTexto = { name: string; imageUrl: string };

// Classes completas (o Tailwind só enxerga texto escrito por inteiro)
const TAMANHOS = {
  grande: { classe: "h-12 w-12", pixels: 48 },
  normal: { classe: "h-9 w-9", pixels: 36 },
} as const;

// O texto de uma publicação ou resposta: "@nome" vira link e "[[ic:123]]" vira o ícone
export function TextoDaPostagem({
  texto,
  existentes,
  icones,
  tamanho = "grande",
}: {
  texto: string;
  existentes: Set<string>;
  icones: Map<number, IconeDoTexto>;
  tamanho?: keyof typeof TAMANHOS;
}) {
  const medidas = TAMANHOS[tamanho];
  const partes: React.ReactNode[] = [];
  let fim = 0;

  for (const achado of texto.matchAll(PADRAO_DE_ICONE)) {
    const inicio = achado.index ?? 0;
    partes.push(
      <TextoComMencoes
        key={`t${inicio}`}
        texto={texto.slice(fim, inicio)}
        existentes={existentes}
      />,
    );
    // Ícone que não existe mais some do texto
    const icone = icones.get(Number(achado[1]));
    if (icone) {
      partes.push(
        <Image
          key={`i${inicio}`}
          src={icone.imageUrl}
          alt={icone.name}
          title={icone.name}
          width={medidas.pixels}
          height={medidas.pixels}
          className={`mx-0.5 inline-block rounded-lg object-contain align-middle ${medidas.classe}`}
        />,
      );
    }
    fim = inicio + achado[0].length;
  }
  partes.push(
    <TextoComMencoes
      key="fim"
      texto={texto.slice(fim)}
      existentes={existentes}
    />,
  );

  return <>{partes}</>;
}
