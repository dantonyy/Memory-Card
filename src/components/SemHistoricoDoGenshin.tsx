"use client";

import type { JogoComHistorico } from "@/lib/gacha-regras";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ImportadorDeHistorico } from "./ImportadorDeHistorico";
import { Botao } from "./ui/Botao";

// Painel de Estatísticas do jogo quando a conta já está conectada, mas o histórico
// ainda não foi importado. Em vez de uma tela em branco, explica e abre o importador
// numa janela, sem sair da página.
export function SemHistoricoDoGenshin({
  accountId,
  jogo,
  codigoDoJogo = "GENSHIN",
}: {
  accountId: number;
  // Nome para mostrar na tela (ex.: "Honkai: Star Rail")
  jogo: string;
  // Qual importador abrir
  codigoDoJogo?: JogoComHistorico;
}) {
  const t = useTranslations("GuiasEstatisticas");
  const dialogo = useRef<HTMLDialogElement>(null);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    if (aberto && !el.open) el.showModal();
    if (!aberto && el.open) el.close();
  }, [aberto]);

  return (
    <div className="flex flex-col items-start gap-4 vidro rounded-[20px] border border-luz p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-xl">
          {t("semHistoricoTitulo", { jogo })}
        </h3>
        <p className="text-sm text-texto-suave">{t("semHistoricoTexto")}</p>
      </div>

      <Botao variante="primario" onClick={() => setAberto(true)}>
        {t("semHistoricoBotao")}
      </Botao>

      <dialog
        ref={dialogo}
        onClose={() => setAberto(false)}
        onClick={(evento) => {
          // Clique no fundo escuro fecha a janela
          if (evento.target === evento.currentTarget) setAberto(false);
        }}
        className="m-auto max-h-[90vh] w-[min(92vw,34rem)] overflow-y-auto rounded-[24px] border border-luz bg-fundo/90 p-6 text-texto shadow-suave backdrop-blur-2xl backdrop:bg-black/60"
      >
        {aberto && (
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-xl">
                {t("semHistoricoTitulo", { jogo })}
              </h2>
              <Botao onClick={() => setAberto(false)} className="shrink-0">
                {t("fechar")}
              </Botao>
            </div>

            <ImportadorDeHistorico
              accountId={accountId}
              jogo={codigoDoJogo}
              iniciarAberto
              aoFechar={() => setAberto(false)}
            />
          </div>
        )}
      </dialog>
    </div>
  );
}
