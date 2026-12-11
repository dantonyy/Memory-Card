"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import {
  AMOSTRA_DA_COR,
  aplicarCorDoSite,
  CORES_DO_SITE,
  lerCorDoSite,
  type CorDoSite,
} from "@/lib/cores-do-site";

// Escolha da cor de destaque do site. A troca aparece na hora; logada, a cor
// também é guardada na conta para acompanhar a pessoa entre dispositivos.
export function EscolherCorDoSite() {
  const t = useTranslations("Configuracoes");
  const { data: sessao } = authClient.useSession();
  // undefined = ainda não mexeu: vale o que veio da conta (ou violeta)
  const [escolhida, setEscolhida] = useState<CorDoSite | undefined>(undefined);

  const atual: CorDoSite =
    escolhida ?? lerCorDoSite(sessao?.user.corDoSite) ?? "violeta";

  const nomes: Record<CorDoSite, string> = {
    violeta: t("corVioleta"),
    ciano: t("corCiano"),
    verde: t("corVerde"),
    rosa: t("corRosa"),
    laranja: t("corLaranja"),
  };

  async function escolher(cor: CorDoSite) {
    const anterior = atual;
    setEscolhida(cor);
    aplicarCorDoSite(cor);

    // Sem login, vale só neste aparelho
    if (!sessao) return;

    const { error } = await authClient.updateUser({
      corDoSite: cor,
    });
    if (error) {
      setEscolhida(anterior);
      aplicarCorDoSite(anterior);
      toast.error(t("corErro"));
      return;
    }
    toast.success(t("corSalva", { cor: nomes[cor] }));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold">{t("corDoSite")}</span>
        <p className="text-xs text-texto-suave">{t("corDoSiteAjuda")}</p>
      </div>

      <div
        role="group"
        aria-label={t("corDoSite")}
        className="grid grid-cols-3 gap-3 sm:grid-cols-5"
      >
        {CORES_DO_SITE.map((cor) => {
          const ativa = cor === atual;
          return (
            <button
              key={cor}
              type="button"
              onClick={() => escolher(cor)}
              aria-pressed={ativa}
              className={`flex min-h-11 flex-col items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
                ativa
                  ? "border-primaria bg-primaria/15 text-texto"
                  : "border-borda bg-cartao text-texto-suave"
              }`}
            >
              <span
                aria-hidden="true"
                className="size-8 rounded-full ring-2 ring-borda"
                style={{ backgroundColor: AMOSTRA_DA_COR[cor] }}
              />
              {nomes[cor]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
