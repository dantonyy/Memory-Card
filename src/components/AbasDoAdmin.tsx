"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const ABAS = [
  { href: "/admin", chave: "painel" },
  { href: "/admin/numeros", chave: "numeros" },
  { href: "/admin/usuarios", chave: "usuarios" },
  { href: "/admin/cargos", chave: "cargos" },
  { href: "/admin/envios", chave: "envios" },
  { href: "/admin/novidades", chave: "novidades" },
  { href: "/moderacao", chave: "moderacao" },
  { href: "/admin/banners", chave: "banners" },
] as const;

// Abas das telas de administração: a aba da página atual fica clara
export function AbasDoAdmin() {
  const t = useTranslations("Admin");
  const caminho = usePathname();

  return (
    <nav aria-label={t("titulo")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {ABAS.map((aba) => {
        const atual = caminho === aba.href;
        return (
          <Link
            key={aba.chave}
            href={aba.href}
            aria-current={atual ? "page" : undefined}
            className={`inline-flex h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors md:h-9 ${
              atual
                ? "border border-transparent bg-texto text-fundo shadow-[0_0_18px_color-mix(in_srgb,var(--texto)_35%,transparent)]"
                : "vidro border border-luz text-texto-suave hover:text-texto"
            }`}
          >
            {t(aba.chave)}
          </Link>
        );
      })}
    </nav>
  );
}
