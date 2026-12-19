"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { authClient } from "@/lib/auth-client";

function nomeDoIdioma(codigo: string) {
  const nome =
    new Intl.DisplayNames([codigo], { type: "language" }).of(codigo) ?? codigo;
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

export function SeletorIdioma() {
  const t = useTranslations("Idioma");
  const locale = useLocale();
  const router = useRouter();
  const caminho = usePathname();
  const { data: sessao } = authClient.useSession();

  function trocar(novoIdioma: string) {
    // Logada: guarda também na conta, para acompanhar a pessoa em outros dispositivos
    if (sessao) {
      void authClient.updateUser({ idioma: novoIdioma });
    }
    router.replace(caminho, { locale: novoIdioma });
  }

  return (
    <label>
      <span className="sr-only">{t("rotulo")}</span>
      <select
        value={locale}
        onChange={(evento) => trocar(evento.target.value)}
        className="vidro h-10 rounded-full border border-luz px-3 text-sm font-semibold text-texto"
      >
        {routing.locales.map((codigo) => (
          <option key={codigo} value={codigo}>
            {nomeDoIdioma(codigo)}
          </option>
        ))}
      </select>
    </label>
  );
}
