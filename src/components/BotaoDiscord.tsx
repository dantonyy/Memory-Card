"use client";

import { useLocale, useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import { IconeDoServico } from "./IconeDoServico";
import { classesDoBotao } from "./ui/Botao";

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
      className={classesDoBotao({ className: "w-full" })}
    >
      <IconeDoServico servico="discord" altura={20} />
      {t("discord")}
    </button>
  );
}
