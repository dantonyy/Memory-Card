import { getFormatter, getTranslations } from "next-intl/server";

// "2 alterações anteriores": fechado por padrão, uma linha por mudança
export async function HistoricoDaAtividade({
  itens,
  agora,
}: {
  itens: {
    id: number;
    status: string | null;
    rating: number | null;
    createdAt: Date;
    happenedAt: Date | null;
  }[];
  agora: Date;
}) {
  if (itens.length === 0) return null;

  const [t, tJogo, format] = await Promise.all([
    getTranslations("Compartilhar"),
    getTranslations("Jogo"),
    getFormatter(),
  ]);

  return (
    <details className="text-xs text-texto-suave">
      <summary className="min-h-8 cursor-pointer py-1.5 font-semibold text-primaria-clara">
        {t("anteriores", { total: itens.length })}
      </summary>
      <ul className="flex flex-col gap-1 border-l border-white/10 pl-3">
        {itens.map((item) => (
          <li key={item.id}>
            {item.status
              ? tJogo(`status.${item.status}`)
              : item.rating != null &&
                t("nota", { nota: format.number(item.rating / 20) })}
            {" · "}
            {item.happenedAt
              ? format.dateTime(item.happenedAt, {
                  dateStyle: "medium",
                  timeZone: "UTC",
                })
              : format.relativeTime(item.createdAt, agora)}
          </li>
        ))}
      </ul>
    </details>
  );
}
