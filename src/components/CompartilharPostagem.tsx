"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { registrarAlcance } from "@/lib/acoes-alcance";
import { codigoDoNavegador, type Canal } from "@/lib/alcance";

const classeOpcao =
  "flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm font-semibold hover:bg-white/10";

// Leva a publicação para fora do site: copiar o link, WhatsApp, X ou o
// menu de compartilhar do próprio aparelho (onde aparecem os outros apps)
export function CompartilharPostagem({ postId }: { postId: number }) {
  const t = useTranslations("Comunidade");
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;

    function aoClicarFora(evento: MouseEvent) {
      if (!raiz.current?.contains(evento.target as Node)) setAberto(false);
    }
    function aoApertarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAberto(false);
    }

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoApertarTecla);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoApertarTecla);
    };
  }, [aberto]);

  // Só é chamado depois de um clique, então "window" existe.
  // O "?de=" diz por onde o link saiu e permite contar as visitas.
  const endereco = (canal: Canal) =>
    `${window.location.origin}/comunidade/${postId}?de=${canal}`;

  // Sem esperar a resposta: se a contagem falhar, o compartilhamento segue
  const contar = (canal: Canal) => {
    registrarAlcance(postId, "SHARE", canal, codigoDoNavegador()).catch(
      () => {},
    );
  };

  async function copiar() {
    setAberto(false);
    try {
      await navigator.clipboard.writeText(endereco("link"));
      contar("link");
      toast.success(t("linkCopiado"));
    } catch {
      toast.error(t("erro"));
    }
  }

  function abrir(base: string, canal: Canal) {
    setAberto(false);
    window.open(
      `${base}${encodeURIComponent(endereco(canal))}`,
      "_blank",
      "noopener,noreferrer",
    );
    contar(canal);
  }

  function maisOpcoes() {
    setAberto(false);
    if (!navigator.share) {
      void copiar();
      return;
    }
    // Fechar o menu do aparelho sem escolher nada também cai no catch
    navigator
      .share({ url: endereco("app") })
      .then(() => contar("app"))
      .catch(() => {});
  }

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
        className="flex h-9 items-center gap-1.5 vidro rounded-full border border-luz px-3 text-xs font-semibold text-texto"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" />
        </svg>
        {t("compartilhar")}
      </button>

      {aberto && (
        <div className="absolute top-full left-0 z-30 mt-2 w-52 rounded-2xl border border-luz bg-fundo/90 p-1.5 backdrop-blur-xl shadow-[0_12px_32px_var(--sombra)]">
          <button type="button" onClick={copiar} className={classeOpcao}>
            {t("copiarLink")}
          </button>
          <button
            type="button"
            onClick={() => abrir("https://wa.me/?text=", "whatsapp")}
            className={classeOpcao}
          >
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => abrir("https://twitter.com/intent/tweet?url=", "x")}
            className={classeOpcao}
          >
            X (Twitter)
          </button>
          <button type="button" onClick={maisOpcoes} className={classeOpcao}>
            {t("maisOpcoes")}
          </button>
        </div>
      )}
    </div>
  );
}
