import type { ReactNode } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { urlCapa } from "@/lib/capa";

// Linha compacta usada nas listas da coluna lateral do Início.
export function LinhaDeJogo({
  jogo,
  detalhe,
  direita,
}: {
  jogo: { title: string; slug: string; coverImageId: string | null };
  detalhe: ReactNode;
  direita?: ReactNode;
}) {
  return (
    <Link href={`/jogos/${jogo.slug}`} className="flex items-center gap-2.5">
      {jogo.coverImageId ? (
        <Image
          src={urlCapa(jogo.coverImageId, "t_cover_small")}
          alt=""
          width={34}
          height={46}
          className="h-[46px] w-[34px] shrink-0 rounded-selo object-cover"
        />
      ) : (
        <span className="h-[46px] w-[34px] shrink-0 rounded-selo bg-cartao-2" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{jogo.title}</span>
        <span className="block truncate text-xs text-texto-suave">{detalhe}</span>
      </span>
      {direita}
    </Link>
  );
}
