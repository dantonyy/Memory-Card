"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { IconePixel } from "./IconePixel";
import { NovaPostagem } from "./NovaPostagem";

// Botão rosa "Publicar" da barra lateral. Abre a janela de nova publicação (um
// <dialog> do navegador: já prende o foco e fecha com Esc). O formulário só existe
// enquanto a janela está aberta, então cada abertura começa do zero.
export function BotaoPublicar() {
  const t = useTranslations("Navegacao");
  const janela = useRef<HTMLDialogElement>(null);
  const [aberta, setAberta] = useState(false);

  function abrir() {
    setAberta(true);
    janela.current?.showModal();
  }

  function fechar() {
    janela.current?.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        aria-haspopup="dialog"
        className="flex w-[72px] flex-col items-center gap-1 text-[11px] font-bold text-texto"
      >
        <span className="flex size-[50px] items-center justify-center rounded-2xl botao-acao text-sobre-acao">
          <IconePixel nome="mais" tamanho={24} />
        </span>
        {t("publicar")}
      </button>

      <dialog
        ref={janela}
        aria-labelledby="publicar-titulo"
        onClose={() => setAberta(false)}
        // Clicar no fundo escuro (fora do cartão) fecha
        onClick={(evento) => {
          if (evento.target === janela.current) fechar();
        }}
        className="m-auto max-h-[90dvh] w-[min(42rem,calc(100vw-2rem))] overflow-y-auto rounded-[28px] border border-luz bg-cartao p-0 text-texto shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)] backdrop:bg-black/65 backdrop:backdrop-blur-sm"
      >
        {aberta && (
          <div className="flex flex-col gap-3 p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="publicar-titulo" className="font-display text-2xl">
                {t("publicar")}
              </h2>
              <button
                type="button"
                onClick={fechar}
                aria-label={t("fechar")}
                className="flex size-11 items-center justify-center rounded-controle border border-luz bg-vidro text-lg text-texto hover:bg-cartao-2"
              >
                ×
              </button>
            </div>
            <NovaPostagem aoPublicar={fechar} />
          </div>
        )}
      </dialog>
    </>
  );
}
