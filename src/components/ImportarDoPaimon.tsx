"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { importarDoPaimon } from "@/lib/acoes-paimon";
import {
  TAMANHO_MAXIMO_DO_PAIMON,
  enxugarArquivoPaimon,
} from "@/lib/paimon-arquivo";

// Segunda forma de importar o Genshin: o arquivo exportado pelo paimon.moe
export function ImportarDoPaimon({ accountId }: { accountId: number }) {
  const t = useTranslations("Gacha");
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  function enviar(arquivo: File) {
    setErro(null);
    iniciar(async () => {
      try {
        const texto = enxugarArquivoPaimon(await arquivo.text());
        if (texto === null) {
          setErro(t("paimonErroArquivo"));
          return;
        }
        if (texto.length > TAMANHO_MAXIMO_DO_PAIMON) {
          setErro(t("paimonErroGrande"));
          return;
        }
        const resultado = await importarDoPaimon(accountId, texto);
        if (resultado.ok) {
          toast.success(
            t("paimonConcluido", {
              novos: resultado.novos,
              cobertos: resultado.cobertos,
            }),
            { duration: 8000 },
          );
          router.refresh();
          return;
        }
        switch (resultado.erro) {
          case "arquivo-invalido":
            setErro(t("paimonErroArquivo"));
            break;
          case "grande":
            setErro(t("paimonErroGrande"));
            break;
          case "uid-nao-confere":
            setErro(t("paimonErroUid"));
            break;
          case "servidor-desconhecido":
            setErro(t("paimonErroServidor"));
            break;
          case "itens-desconhecidos":
            setErro(t("paimonErroItens", { itens: resultado.detalhe ?? "" }));
            break;
          default:
            setErro(t("paimonErroGeral"));
        }
      } catch {
        setErro(t("paimonErroGeral"));
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 border-t border-luz pt-3">
      <h4 className="text-sm font-bold">{t("paimonTitulo")}</h4>
      <p className="text-xs text-texto-suave">{t("paimonAjuda")}</p>
      <label className="flex h-10 cursor-pointer items-center self-start rounded-controle border border-luz bg-white/5 px-4 text-sm font-semibold text-texto has-disabled:opacity-60 has-focus-visible:ring-2 has-focus-visible:ring-primaria">
        {pendente ? t("paimonEnviando") : t("paimonEscolher")}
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
