"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { authClient } from "@/lib/auth-client";
import { aplicarCorDoSite, lerCorDoSite } from "@/lib/cores-do-site";

const CHAVE = "preferencias-sincronizadas";

// Não desenha nada na tela: só alinha o dispositivo com as preferências da conta.
export function SincronizarPreferencias() {
  const { data: sessao } = authClient.useSession();
  const locale = useLocale();
  const router = useRouter();
  const caminho = usePathname();

  const usuario = sessao?.user;
  const sessaoId = sessao?.session.id;

  useEffect(() => {
    if (!usuario || !sessaoId) return;

    // Sincroniza só uma vez por login (por aba)
    try {
      if (sessionStorage.getItem(CHAVE) === sessaoId) return;
      sessionStorage.setItem(CHAVE, sessaoId);
    } catch {
      // sem sessionStorage: sincroniza mesmo assim
    }

    const modoAtual =
      document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const faltaNaConta: { modo?: string; idioma?: string } = {};

    // Tema
    if (usuario.modo === "light" || usuario.modo === "dark") {
      if (usuario.modo !== modoAtual) {
        document.documentElement.dataset.theme = usuario.modo;
        try {
          localStorage.setItem("tema", usuario.modo);
        } catch {
          // navegador bloqueou o armazenamento
        }
      }
    } else {
      faltaNaConta.modo = modoAtual;
    }

    // Cor do site: a da conta manda. Sem cor na conta, limpa o que o navegador
    // tiver guardado (ex.: de uma versão antiga do site) e volta à padrão.
    aplicarCorDoSite(lerCorDoSite(usuario.corDoSite));

    // Idioma
    const idiomaSalvo = routing.locales.find((l) => l === usuario.idioma);
    if (idiomaSalvo) {
      if (idiomaSalvo !== locale) {
        router.replace(caminho, { locale: idiomaSalvo });
      }
    } else {
      faltaNaConta.idioma = locale;
    }

    // Conta sem preferência salva: guarda o que a pessoa está usando agora
    if (Object.keys(faltaNaConta).length > 0) {
      void authClient.updateUser(faltaNaConta);
    }
  }, [usuario, sessaoId, locale, router, caminho]);

  return null;
}
