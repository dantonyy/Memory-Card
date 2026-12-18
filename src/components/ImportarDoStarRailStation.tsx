"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { importarCsvDoStarRailStation } from "@/lib/acoes-srs";
import { TAMANHO_MAXIMO_DO_CSV } from "@/lib/srs-csv";

// Segunda forma de importar o HSR: o CSV exportado pelo Star Rail Station
export function ImportarDoStarRailStation({
  accountId,
}: {
  accountId: number;
}) {
  const t = useTranslations("Gacha");
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  function enviar(arquivo: File) {
    setErro(null);
    if (arquivo.size > TAMANHO_MAXIMO_DO_CSV) {
      setErro(t("srsErroGrande"));
      return;
    }
    iniciar(async () => {
      try {
        const resultado = await importarCsvDoStarRailStation(
          accountId,
          await arquivo.text(),
        );
        if (resultado.ok) {
          toast.success(
            t("srsConcluido", {
              novos: resultado.novos,
              conhecidos: resultado.conhecidos,
            }),
            { duration: 8000 },
          );
          router.refresh();
          return;
        }
        setErro(
          resultado.erro === "grande"
            ? t("srsErroGrande")
            : resultado.erro === "arquivo"
              ? t("srsErroArquivo")
              : resultado.erro === "catalogo"
                ? t("srsErroCatalogo")
                : t("srsErroGeral"),
        );
      } catch {
        setErro(t("srsErroGeral"));
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 border-t border-luz pt-3">
      <h4 className="text-sm font-bold">{t("srsTitulo")}</h4>
      <p className="text-xs text-texto-suave">{t("srsAjuda")}</p>
      <label className="flex h-10 cursor-pointer items-center self-start rounded-controle border border-luz bg-white/5 px-4 text-sm font-semibold text-texto has-disabled:opacity-60 has-focus-visible:ring-2 has-focus-visible:ring-primaria">
        {pendente ? t("srsEnviando") : t("srsEscolher")}
        <input
          type="file"
          accept=".csv,text/csv"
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
