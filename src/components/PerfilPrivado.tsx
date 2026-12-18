import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { classesDoBotao } from "./ui/Botao";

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
    <div className="vidro flex flex-col items-center gap-3 rounded-[20px] border border-luz p-5 text-center md:p-8">
      <div className="flex size-16 items-center justify-center rounded-full border border-perigo/50 bg-perigo/15 text-perigo">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 018 0v4" />
        </svg>
      </div>
      <h2 className="font-display text-[26px]">{t("perfilPrivadoTitulo")}</h2>
      <p className="max-w-md text-sm text-texto-suave">
        {pedidoEnviado
          ? t("perfilPrivadoPendente")
          : logado
            ? t("perfilPrivadoTexto")
            : t("perfilPrivadoEntrar")}
      </p>
      {!logado && (
        <Link href="/entrar" className={classesDoBotao({ variante: "primario" })}>
          {t("entrarParaSeguir")}
        </Link>
      )}
    </div>
  );
}
