"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { IconeDoServico } from "./IconeDoServico";

export function BotaoVincularDiscord() {
  const t = useTranslations("Conexoes");
  const [carregando, setCarregando] = useState(false);

  async function vincular() {
    setCarregando(true);
    const aviso = toast.loading(t("conectandoDiscord"));

    // Em caso de sucesso o navegador é redirecionado para o Discord
    const { error } = await authClient.linkSocial({
      provider: "discord",
      // O "?discord=ok" faz a página mostrar o aviso de sucesso quando a pessoa volta
      callbackURL: "/configuracoes?secao=conexoes&discord=ok",
    });

    if (error) {
      toast.error(t("erroDiscord"), { id: aviso, duration: 10000 });
      setCarregando(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={vincular}
        disabled={carregando}
        className="flex h-10 w-fit items-center gap-2 rounded-full bg-primaria px-5 text-sm font-semibold text-sobre-primaria shadow-suave disabled:opacity-60"
      >
        <IconeDoServico servico="discord" altura={18} branco />
        {carregando ? t("conectando") : t("vincularDiscord")}
      </button>
    </div>
  );
}
