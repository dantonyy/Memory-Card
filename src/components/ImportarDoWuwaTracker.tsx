"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { importarDoWuwaTracker } from "@/lib/acoes-wuwatracker";
import { TAMANHO_MAXIMO_DO_WUWATRACKER } from "@/lib/wuwatracker";

// Segunda forma de importar o Wuthering Waves: o JSON exportado pelo WuWa Tracker.
// Traz o histórico antigo, que a API do jogo já não informa.
export function ImportarDoWuwaTracker({ accountId }: { accountId: number }) {
  const t = useTranslations("Gacha");
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  // O arquivo traz campos que não usamos; só mandamos o necessário (o limite de
  // envio é de 1 MB). null = não é um arquivo do WuWa Tracker.
  function enxugar(texto: string): string | null {
    try {
      const dados: unknown = JSON.parse(texto.replace(/^\uFEFF/, ""));
      const raiz = dados as { playerId?: unknown; pulls?: unknown } | null;
      if (!raiz || !Array.isArray(raiz.pulls)) return null;
      return JSON.stringify({
        playerId: raiz.playerId,
        pulls: raiz.pulls.map((p: Record<string, unknown>) => ({
          cardPoolType: p?.cardPoolType,
          resourceId: p?.resourceId,
          qualityLevel: p?.qualityLevel,
          name: p?.name,
          time: p?.time,
          group: p?.group,
        })),
      });
    } catch {
      return null;
    }
  }

  function enviar(arquivo: File) {
    setErro(null);
    iniciar(async () => {
      try {
        const enxuto = enxugar(await arquivo.text());
        if (enxuto === null) {
          setErro(t("wuwaTrackerErroArquivo"));
          return;
        }
        if (enxuto.length > TAMANHO_MAXIMO_DO_WUWATRACKER) {
          setErro(t("wuwaTrackerErroGrande"));
          return;
        }
        const resultado = await importarDoWuwaTracker(accountId, enxuto);
        if (resultado.ok) {
          toast.success(
            t("wuwaTrackerConcluido", {
              novos: resultado.novos,
              cobertos: resultado.cobertos,
            }),
            { duration: 8000 },
          );
          router.refresh();
          return;
        }
        setErro(
          resultado.erro === "grande"
            ? t("wuwaTrackerErroGrande")
            : resultado.erro === "arquivo"
              ? t("wuwaTrackerErroArquivo")
              : resultado.erro === "uid"
                ? t("wuwaTrackerErroUid")
                : resultado.erro === "horarios"
                  ? t("wuwaTrackerErroHorarios")
                  : t("wuwaTrackerErroGeral"),
        );
      } catch {
        setErro(t("wuwaTrackerErroGeral"));
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 border-t border-luz pt-3">
      <h4 className="text-sm font-bold">{t("wuwaTrackerTitulo")}</h4>
      <p className="text-xs text-texto-suave">{t("wuwaTrackerAjuda")}</p>
      <label className="flex h-10 cursor-pointer items-center self-start rounded-controle border border-luz bg-white/5 px-4 text-sm font-semibold text-texto has-disabled:opacity-60 has-focus-visible:ring-2 has-focus-visible:ring-primaria">
        {pendente ? t("wuwaTrackerEnviando") : t("wuwaTrackerEscolher")}
        <input
          type="file"
          accept=".json,application/json"
          disabled={pendente}
          className="sr-only"
          onChange={(evento) => {
            const arquivo = evento.target.files?.[0];
            // Limpa o campo para poder escolher o mesmo arquivo de novo
            evento.target.value = "";
            if (arquivo) enviar(arquivo);
          }}
        />
      </label>
      {erro && (
        <p role="alert" className="text-xs font-semibold text-destaque">
          {erro}
        </p>
      )}
    </div>
  );
}
