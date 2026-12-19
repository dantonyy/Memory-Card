import { useTranslations } from "next-intl";

// Selo discreto da relação entre mim e outra pessoa:
// amigos = nos seguimos; segueVoce = ela me segue e eu ainda não sigo de volta.
export function SeloDeAmizade({ tipo }: { tipo: "amigos" | "segueVoce" }) {
  const t = useTranslations("PerfilPublico");

  if (tipo === "amigos") {
    return (
      <span
        title={t("seloAmigosDica")}
        className="inline-flex items-center gap-1 rounded-full bg-primaria/20 px-2.5 py-0.5 text-xs font-semibold text-primaria-clara"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4 2.2h4C14.6 6.1 16 5 18 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z" />
        </svg>
        {t("seloAmigos")}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-white/[.08] px-2.5 py-0.5 text-xs font-semibold text-texto-suave">
      {t("seloSegueVoce")}
    </span>
  );
}
