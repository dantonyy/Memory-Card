"use client";

import { useLocale, useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import { IconeDoServico } from "./IconeDoServico";

export function BotaoDiscord() {
  const t = useTranslations("Social");
  const locale = useLocale();

  function entrar() {
    authClient.signIn.social({
      provider: "discord",
      callbackURL: `/${locale}`,
      errorCallbackURL: `/${locale}/entrar`,
    });
  }

  return (
    <button
      type="button"
      onClick={entrar}
      className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-borda bg-cartao-2 font-semibold text-texto"
    >
      <IconeDoServico servico="discord" altura={22} />
      {t("discord")}
    </button>
  );
}
