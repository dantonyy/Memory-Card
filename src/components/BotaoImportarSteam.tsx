"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { classesDoBotao } from "./ui/Botao";
import { useRouter } from "@/i18n/navigation";
import { importarSteam } from "@/lib/acoes-conexoes";

const CHAVES_DE_ERRO = {
  "sem-steam": "importacaoSemSteam",
  privado: "importacaoPrivada",
  falha: "importacaoFalha",
} as const;

export function BotaoImportarSteam() {
  const t = useTranslations("Conexoes");
  const router = useRouter();
  const [importando, iniciar] = useTransition();

  function importar() {
    // Aviso de "carregando" que vira sucesso ou erro quando termina
    const aviso = toast.loading(t("importandoAviso"));

    iniciar(async () => {
      try {
        const resultado = await importarSteam();

        if (!resultado.ok) {
          toast.error(t(CHAVES_DE_ERRO[resultado.erro]), {
            id: aviso,
            duration: 10000,
          });
          return;
        }

        const { conquistas } = resultado;
        const detalhes = [
          conquistas.privado
            ? t("conquistasPrivadas")
            : t("conquistasOk", { count: conquistas.atualizados }),
          resultado.semCatalogo > 0
            ? t("importacaoSemCatalogo", { count: resultado.semCatalogo })
            : "",
        ];

        toast.success(
          t("importacaoOk", {
            importados: resultado.importados,
            atualizados: resultado.atualizados,
          }),
          {
            id: aviso,
            duration: 10000,
            description: detalhes.filter(Boolean).join(" "),
          },
        );
        router.refresh();
      } catch {
        toast.error(t("importacaoFalha"), { id: aviso, duration: 10000 });
      }
    });
  }

  return (
    <button
      type="button"
      onClick={importar}
      disabled={importando}
      className={classesDoBotao({ variante: "primario", tamanho: "compacto", className: "w-fit" })}
    >
      {importando ? t("importando") : t("importar")}
    </button>
  );
}
