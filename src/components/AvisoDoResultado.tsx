"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";

// Mostra o resultado da volta da Steam/Discord (que vem na URL) como um aviso
// e limpa o endereço, para o aviso não repetir ao atualizar a página.
export function AvisoDoResultado({
  steam,
  erroDiscord,
}: {
  steam: "ok" | "erro" | "emUso" | null;
  erroDiscord: boolean;
}) {
  const t = useTranslations("Conexoes");
  const router = useRouter();
  const jaMostrou = useRef(false);

  useEffect(() => {
    if (jaMostrou.current) return;
    if (!steam && !erroDiscord) return;
    jaMostrou.current = true;

    if (steam === "ok") {
      toast.success(t("resultado.ok"), { id: "resultado-steam" });
    } else if (steam) {
      toast.error(t(`resultado.${steam}`), { id: "resultado-steam" });
    }
    if (erroDiscord) {
      toast.error(t("erroDiscord"), { id: "resultado-discord" });
    }

    // Tira ?steam=... e ?error=... do endereço
    router.replace("/conexoes");
  }, [steam, erroDiscord, router, t]);

  return null;
}
