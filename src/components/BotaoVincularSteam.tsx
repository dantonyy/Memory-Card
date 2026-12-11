"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

// Link comum (não o Link do Next): leva para uma rota de API que redireciona para a Steam.
// Ao clicar, mostra na hora que está conectando.
export function BotaoVincularSteam({ trocar }: { trocar: boolean }) {
  const t = useTranslations("Conexoes");
  const [conectando, setConectando] = useState(false);

  // Se a pessoa voltar da Steam com o botão "voltar", destrava o botão
  useEffect(() => {
    function aoVoltar(evento: PageTransitionEvent) {
      if (evento.persisted) {
        setConectando(false);
        toast.dismiss("conectando-steam");
      }
    }
    window.addEventListener("pageshow", aoVoltar);
    return () => window.removeEventListener("pageshow", aoVoltar);
  }, []);

  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a
      href="/api/steam/vincular"
      aria-disabled={conectando}
      onClick={(evento) => {
        if (conectando) {
          evento.preventDefault();
          return;
        }
        setConectando(true);
        toast.loading(t("conectandoSteam"), { id: "conectando-steam" });
      }}
      className={`flex h-10 items-center rounded-full bg-primaria px-5 text-sm font-semibold text-sobre-primaria shadow-suave ${
        conectando ? "pointer-events-none opacity-60" : ""
      }`}
    >
      {conectando ? t("conectando") : trocar ? t("trocar") : t("vincular")}
    </a>
  );
}
