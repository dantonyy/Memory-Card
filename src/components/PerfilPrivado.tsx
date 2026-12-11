import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

// Aviso no lugar do conteúdo de um perfil privado, para quem ainda não foi aceito.
// O botão de seguir / pedir para seguir fica no cabeçalho do perfil.
export async function PerfilPrivado({
  logado,
  pedidoEnviado,
}: {
  logado: boolean;
  pedidoEnviado: boolean;
}) {
  const t = await getTranslations("PerfilPublico");

  return (
    <div className="flex flex-col items-center gap-3 rounded-cartao bg-cartao p-8 text-center shadow-suave">
      <svg
        width="36"
        height="36"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="text-primaria-clara"
      >
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 018 0v4" />
      </svg>
      <h2 className="font-display text-2xl font-semibold">
        {t("perfilPrivadoTitulo")}
      </h2>
      <p className="max-w-md text-sm text-texto-suave">
        {pedidoEnviado
          ? t("perfilPrivadoPendente")
          : logado
            ? t("perfilPrivadoTexto")
            : t("perfilPrivadoEntrar")}
      </p>
      {!logado && (
        <Link
          href="/entrar"
          className="rounded-full bg-primaria px-5 py-2 font-semibold text-sobre-primaria"
        >
          {t("entrarParaSeguir")}
        </Link>
      )}
    </div>
  );
}
