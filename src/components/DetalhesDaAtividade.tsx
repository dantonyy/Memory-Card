import { getTranslations } from "next-intl/server";
import { COMECOS_DE_FRASE } from "@/lib/sentimentos";

// Sentimento e comentário que acompanham uma atividade compartilhada
export async function DetalhesDaAtividade({
  comeco,
  emoji,
  sentimento,
  comentario,
}: {
  comeco: string | null;
  emoji: string | null;
  sentimento: string | null;
  comentario: string | null;
}) {
  if (!emoji && !sentimento && !comentario) return null;

  const t = await getTranslations("Compartilhar");
  const inicio = COMECOS_DE_FRASE.find((valor) => valor === comeco);

  return (
    <div className="mt-1 flex flex-col gap-1">
      {(emoji || sentimento) && (
        <p className="text-sm break-words text-texto">
          {emoji}{" "}
          {sentimento &&
            `${inicio ? t(`comeco.${inicio}`).toLowerCase() : ""} ${sentimento}`}
        </p>
      )}
      {comentario && (
        <p className="rounded-xl bg-white/[.06] px-3 py-2 text-sm break-words whitespace-pre-line text-texto">
          {comentario}
        </p>
      )}
    </div>
  );
}
