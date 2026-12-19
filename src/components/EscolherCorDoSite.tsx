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

// Escolha do tema de cores do site. A troca aparece na hora; logada, a cor
// também é guardada na conta para acompanhar a pessoa entre dispositivos.
export function EscolherCorDoSite() {
  const t = useTranslations("Configuracoes");
  const { data: sessao } = authClient.useSession();
  // undefined = ainda não mexeu: vale o que veio da conta (ou aurora)
  const [escolhida, setEscolhida] = useState<CorDoSite | undefined>(undefined);

  const atual: CorDoSite =
    escolhida ?? lerCorDoSite(sessao?.user.corDoSite) ?? "aurora";

  const nomes: Record<CorDoSite, string> = {
    aurora: t("corAurora"),
    fogueira: t("corFogueira"),
    violeta: t("corVioleta"),
    arcade: t("corArcade"),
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
        <span className="text-sm font-bold">{t("corDoSite")}</span>
        <p className="text-xs text-texto-suave">{t("corDoSiteAjuda")}</p>
      </div>

      <div
        role="group"
        aria-label={t("corDoSite")}
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {CORES_DO_SITE.map((cor) => {
          const ativa = cor === atual;
          return (
            <button
              key={cor}
              type="button"
              onClick={() => escolher(cor)}
              aria-pressed={ativa}
              className={`flex min-h-11 flex-col gap-2 rounded-2xl border p-3 text-left text-[13px] font-semibold ${
                ativa
                  ? "border-primaria-clara/70 bg-primaria/15 text-texto"
                  : "border-white/10 bg-white/[.04] text-texto-suave hover:bg-white/[.07]"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-16 w-full rounded-[10px]"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${AMOSTRA_DA_COR[cor]}, color-mix(in srgb, ${AMOSTRA_DA_COR[cor]} 35%, black))`,
                }}
              />
              {nomes[cor]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
