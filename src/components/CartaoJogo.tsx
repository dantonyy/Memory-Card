import Image from "next/image";
import { getFormatter } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { urlCapa } from "@/lib/jogos";
import { ChipNota } from "./ChipNota";

type Props = {
  jogo: {
    title: string;
    slug: string;
    coverImageId: string | null;
    totalRating: number | null;
  };
  // Opcional: quando vem, mostra a data de lançamento embaixo do título
  lancamento?: Date | null;
};

export async function CartaoJogo({ jogo, lancamento }: Props) {
  const format = await getFormatter();

  // UTC para o dia não voltar um para trás no horário do Brasil
  const dataLancamento = lancamento
    ? format.dateTime(lancamento, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "UTC",
      })
    : null;

  return (
    <Link
      href={`/jogos/${jogo.slug}`}
      className="relative block aspect-[3/4] overflow-hidden rounded-controle bg-cartao shadow-suave"
    >
      {jogo.coverImageId && (
        <Image
          src={urlCapa(jogo.coverImageId)}
          alt=""
          fill
          sizes="(min-width: 768px) 196px, 144px"
          className="object-cover"
        />
      )}

      {jogo.totalRating != null && (
        <div className="absolute top-2 left-2">
          <ChipNota nota={jogo.totalRating} />
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-tinta/85 to-transparent p-2.5 pt-10 text-white">
        <span className="line-clamp-2 font-display text-sm leading-tight font-bold">
          {jogo.title}
        </span>
        {dataLancamento && (
          <time
            dateTime={lancamento!.toISOString()}
            className="mt-1 block text-xs font-semibold text-white/80"
          >
            {dataLancamento}
          </time>
        )}
      </div>
    </Link>
  );
}
