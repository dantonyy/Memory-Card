import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export type Ideia = {
  id: number;
  nome: string;
  usuario: string | null;
  trecho: string;
};

// Crédito para quem sugeriu o que entrou na versão
export function IdeiasDaVersao({
  ideias,
  aoAbrir,
}: {
  ideias: Ideia[];
  aoAbrir?: () => void;
}) {
  const t = useTranslations("Novidades");
  if (ideias.length === 0) return null;

  return (
    <div className="flex flex-col gap-1 rounded-xl border-2 border-nota p-3">
      <p className="text-sm font-bold">{t("ideias")}</p>
      <ul className="flex flex-col gap-1 text-sm">
        {ideias.map((ideia) => (
          <li key={ideia.id} className="break-words">
            {ideia.usuario ? (
              <Link
                href={`/u/${ideia.usuario}`}
                onClick={aoAbrir}
                className="font-semibold text-primaria-clara hover:underline"
              >
                {ideia.nome}
              </Link>
            ) : (
              <span className="font-semibold">{ideia.nome}</span>
            )}
            <span className="text-texto-suave">: {ideia.trecho}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
