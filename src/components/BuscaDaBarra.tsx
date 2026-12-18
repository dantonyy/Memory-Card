"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { CampoBusca } from "./CampoBusca";
import { IconePixel } from "./IconePixel";

// Botão de lupa da barra lateral: abre o campo de busca num painel de vidro no
// alto da página. Trocar de página fecha o painel.
export function BuscaDaBarra({
  destinos,
}: {
  destinos: ComponentProps<typeof CampoBusca>["destinos"];
}) {
  const t = useTranslations("Topo");
  const caminho = usePathname();
  // Guarda em que página foi aberto: mudou a página, "aberto" vira falso sozinho
  const [abertoEm, setAbertoEm] = useState<string | null>(null);
  const aberto = abertoEm === caminho;
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    raiz.current?.querySelector("input")?.focus();

    function aoClicarFora(evento: MouseEvent) {
      if (raiz.current && !raiz.current.contains(evento.target as Node)) {
        setAbertoEm(null);
      }
    }
    function aoApertarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAbertoEm(null);
    }

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoApertarTecla);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoApertarTecla);
    };
  }, [aberto]);

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        aria-label={t("busca")}
        aria-expanded={aberto}
        onClick={() => setAbertoEm(aberto ? null : caminho)}
        className="flex size-11 items-center justify-center rounded-controle border border-luz bg-vidro text-texto backdrop-blur-xl hover:bg-cartao-2"
      >
        <IconePixel nome="busca" tamanho={20} />
      </button>

      {aberto && (
        <div className="fixed top-6 left-[max(9rem,calc((100vw-1400px)/2+9rem))] z-50 w-[min(26rem,calc(100vw-11rem))] rounded-cartao border border-luz bg-cartao/90 p-2 shadow-[0_12px_32px_var(--sombra)] backdrop-blur-xl">
          <CampoBusca destinos={destinos} />
        </div>
      )}
    </div>
  );
}
