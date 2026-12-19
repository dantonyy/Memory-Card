"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { definirBordaDoAvatar } from "@/lib/acoes-perfil";
import { authClient } from "@/lib/auth-client";
import {
  BORDAS_DE_AVATAR,
  lerBordaDeAvatar,
  type BordaDeAvatar,
} from "@/lib/bordas-de-avatar";
import { Avatar } from "./Avatar";

// Escolha da borda da foto (em Configurações). Cada opção já mostra a sua
// própria foto com a borda, e a mudança é salva na hora.
export function EscolherBordaDoAvatar() {
  const t = useTranslations("BordasDeAvatar");
  const { data: sessao } = authClient.useSession();
  // undefined = ainda não mexeu: vale o que veio da sessão
  const [escolhida, setEscolhida] = useState<BordaDeAvatar | null | undefined>(
    undefined,
  );
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  if (!sessao) return null;

  const atual =
    escolhida !== undefined
      ? escolhida
      : lerBordaDeAvatar(sessao.user.bordaDoAvatar);

  const nomes: Record<BordaDeAvatar, string> = {
    brasa: t("brasa"),
    menta: t("menta"),
    ouro: t("ouro"),
    duplo: t("duplo"),
    neon: t("brilho"),
    "arco-iris": t("porDoSol"),
  };

  function escolher(borda: BordaDeAvatar | null) {
    const anterior = atual;
    setErro(false);
    setEscolhida(borda);
    iniciar(async () => {
      const resultado = await definirBordaDoAvatar(borda);
      if (resultado.ok) {
        // Avisa o menu do topo para buscar a sessão de novo
        authClient.$store.notify("$sessionSignal");
      } else {
        setEscolhida(anterior);
        setErro(true);
      }
    });
  }

  const opcoes: { chave: BordaDeAvatar | null; rotulo: string }[] = [
    { chave: null, rotulo: t("nenhuma") },
    ...BORDAS_DE_AVATAR.map((chave) => ({ chave, rotulo: nomes[chave] })),
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase">{t("titulo")}</h2>
        <p className="text-sm text-texto-suave">{t("ajuda")}</p>
      </div>

      <div role="group" aria-label={t("titulo")} className="grid grid-cols-3 gap-3 md:grid-cols-4">
        {opcoes.map((opcao) => {
          const ativa = opcao.chave === atual;
          return (
            <button
              key={opcao.chave ?? "nenhuma"}
              type="button"
              onClick={() => escolher(opcao.chave)}
              disabled={pendente}
              aria-pressed={ativa}
              className={`flex min-h-11 flex-col items-center gap-3 rounded-2xl border p-4 text-xs font-semibold disabled:opacity-60 ${
                ativa
                  ? "border-primaria-clara/70 bg-primaria/15 text-texto"
                  : "border-white/10 bg-white/[.04] text-texto-suave hover:bg-white/[.07]"
              }`}
            >
              <Avatar
                image={sessao.user.image}
                nome={sessao.user.name}
                borda={opcao.chave}
              />
              {opcao.rotulo}
            </button>
          );
        })}
      </div>

      {erro && (
        <p role="alert" className="text-xs font-semibold text-perigo">
          {t("erro")}
        </p>
      )}
    </div>
  );
}
