import { getFormatter } from "next-intl/server";
import { IconePixel } from "./IconePixel";

// "nota" vem na escala interna de 0 a 100. Há duas leituras dela:
// - nota do IGDB (padrão): o selo mostra de 0 a 10, então 94 vira "9,4";
// - nota de uma pessoa (estrelas): cada estrela vale 20, então 90 vira "4,5".
// A cor segue o anel de nota da marca: dourado de 9 para cima, violeta de 7 a 9 e
// cinza abaixo de 7 (sempre pela escala de 0 a 10).
export async function ChipNota({
  nota,
  estrelas = false,
}: {
  nota: number;
  estrelas?: boolean;
}) {
  const formato = await getFormatter();

  const texto = estrelas
    ? formato.number(nota / 20, { maximumFractionDigits: 1 })
    : formato.number(nota / 10, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });

  const de0a10 = nota / 10;
  const cor =
    de0a10 >= 9
      ? "bg-amarelo text-tinta"
      : de0a10 >= 7
        ? "bg-primaria text-sobre-primaria"
        : "bg-cartao-2 text-texto-suave";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-selo px-2 py-0.5 text-sm font-bold ${cor}`}
    >
      <IconePixel nome="estrela" tamanho={14} />
      {texto}
    </span>
  );
}
