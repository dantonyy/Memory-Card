"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useEffect, useState, useTransition } from "react";
import {
  buscarMinhaPrivacidade,
  definirPrivacidade,
  type CampoDePrivacidade,
} from "@/lib/acoes-privacidade";

type Escolhas = { perfil: boolean; atividade: boolean; biblioteca: boolean };

// Privacidade da conta (em Configurações): interruptores que salvam na hora.
// Ligado = público para os outros. O dono sempre vê tudo.
export function PrivacidadeDaConta() {
  const t = useTranslations("PrivacidadeDaConta");
  const [escolhas, setEscolhas] = useState<Escolhas | null>(null);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  useEffect(() => {
    let ativo = true;
    buscarMinhaPrivacidade().then((atual) => {
      if (ativo) setEscolhas(atual);
    });
    return () => {
      ativo = false;
    };
  }, []);

  function alternar(campo: CampoDePrivacidade) {
    if (!escolhas) return;
    const anterior = escolhas;
    const novoValor = !escolhas[campo];
    setErro(false);
    setEscolhas({ ...escolhas, [campo]: novoValor });
    const idDoAviso = `privacidade-${campo}`;
    iniciar(async () => {
      toast.loading(t("avisoSalvando"), { id: idDoAviso });
      const resultado = await definirPrivacidade(campo, novoValor);
      if (!resultado.ok) {
        setEscolhas(anterior);
        setErro(true);
        toast.error(t("erro"), { id: idDoAviso });
        return;
      }
      const texto =
        campo === "perfil"
          ? novoValor
            ? t("avisoPerfilPublico")
            : t("avisoPerfilPrivado")
          : t("avisoSalvo");
      toast.success(texto, { id: idDoAviso });
    });
  }

  const linhas: {
    campo: CampoDePrivacidade;
    titulo: string;
    ajuda: string;
  }[] = [
    {
      campo: "perfil",
      titulo: t("perfil"),
      ajuda: t("perfilAjuda"),
    },
    {
      campo: "atividade",
      titulo: t("atividade"),
      ajuda: t("atividadeAjuda"),
    },
    {
      campo: "biblioteca",
      titulo: t("biblioteca"),
      ajuda: t("bibliotecaAjuda"),
    },
  ];

  return (
    <section aria-labelledby="privacidade-titulo" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2
          id="privacidade-titulo"
          className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase"
        >
          {t("secao")}
        </h2>
        <p className="text-sm text-texto-suave">{t("ajuda")}</p>
      </div>

      <ul className="flex flex-col gap-2">
        {linhas.map((linha) => {
          const ligado = escolhas?.[linha.campo] ?? true;
          return (
            <li
              key={linha.campo}
              className="flex items-center justify-between gap-4 rounded-2xl border border-white/[.07] bg-white/[.04] px-4 py-3"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span
                  id={`privacidade-${linha.campo}`}
                  className="text-sm font-bold"
                >
                  {linha.titulo}
                </span>
                <span className="text-xs leading-snug text-texto-suave">
                  {linha.ajuda}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={ligado}
                aria-labelledby={`privacidade-${linha.campo}`}
                onClick={() => alternar(linha.campo)}
                disabled={pendente || escolhas === null}
                className="flex min-h-11 shrink-0 items-center disabled:opacity-60"
              >
                <span
                  aria-hidden="true"
                  className={`relative h-[26px] w-[46px] rounded-full transition-colors ${
                    ligado
                      ? "bg-linear-to-r from-[#7B3CFF] to-[#B04BFF]"
                      : "bg-white/[.14]"
                  }`}
                >
                  <span
                    className={`absolute top-[3px] size-5 rounded-full bg-white transition-all ${
                      ligado ? "left-[23px]" : "left-[3px]"
                    }`}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {erro && (
        <p role="alert" className="text-xs font-semibold text-perigo">
          {t("erro")}
        </p>
      )}
    </section>
  );
}
