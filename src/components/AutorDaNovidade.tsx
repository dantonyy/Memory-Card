import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { arroba } from "@/lib/arroba";

export type Autor = { name: string; username: string | null } | null;

export function AutorDaNovidade({
  autor,
  aoAbrir,
}: {
  autor: Autor;
  aoAbrir?: () => void;
}) {
  const t = useTranslations("Novidades");
  // Novidade sem autor, ou conta sem nome de usuário: não há perfil para abrir
  if (!autor?.username) return null;

  return (
    <p className="text-xs text-texto-suave">
      {t("por")}{" "}
      <Link
        href={`/u/${autor.username}`}
        onClick={aoAbrir}
        className="font-semibold text-primaria-clara hover:underline"
      >
        {arroba(autor)}
      </Link>
    </p>
  );
}
