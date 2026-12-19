"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { IconeDoServico } from "./IconeDoServico";
import { classesDoBotao } from "./ui/Botao";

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
      className={`${classesDoBotao({
        variante: trocar ? "secundario" : "primario",
        tamanho: "compacto",
      })} ${conectando ? "pointer-events-none opacity-60" : ""}`}
    >
      <IconeDoServico servico="steam" altura={18} branco />
      {conectando ? t("conectando") : trocar ? t("trocar") : t("vincular")}
    </a>
  );
}
