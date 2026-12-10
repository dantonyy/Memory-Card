"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

// Cadeado de público/privado, reutilizável. Quem usa passa a função do servidor
// que salva (acao). Verde + cadeado aberto = público; vermelho + cadeado
// fechado = privado. O texto sempre acompanha a cor.
export function CadeadoDePrivacidade({
  publico: publicoInicial,
  acao,
  rotulo,
}: {
  publico: boolean;
  acao: (publico: boolean) => Promise<{ ok: boolean }>;
  // O que está sendo controlado (leitores de tela: "Histórico do Genshin")
  rotulo: string;
}) {
  const t = useTranslations("Privacidade");
  const router = useRouter();
  const [publico, setPublico] = useState(publicoInicial);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  function alternar() {
    const novo = !publico;
    setErro(false);
    setPublico(novo);
    iniciar(async () => {
      const resultado = await acao(novo);
      if (resultado.ok) {
        router.refresh();
      } else {
        // Não salvou: volta ao estado anterior
        setPublico(!novo);
        setErro(true);
      }
    });
  }

  const estado = publico ? t("publico") : t("privado");
  const descricao = publico ? t("descricaoPublico") : t("descricaoPrivado");
  const proximaAcao = publico ? t("tornarPrivado") : t("tornarPublico");

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={alternar}
        disabled={pendente}
        title={`${descricao} · ${proximaAcao}`}
        aria-label={`${rotulo}: ${estado}. ${proximaAcao}`}
        className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
          publico
            ? "border-menta/50 bg-menta/15 text-menta"
            : "border-destaque/50 bg-destaque/15 text-destaque"
        }`}
      >
        {/* Cadeado: aberto quando público, fechado quando privado */}
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="11" width="16" height="9" rx="2" />
          {publico ? (
            <path d="M8 11V8a4 4 0 017.5-2" />
          ) : (
            <path d="M8 11V8a4 4 0 018 0v3" />
          )}
        </svg>
        <span>{estado}</span>
        {/* Ícone de troca: indica que o botão é clicável */}
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="opacity-70"
        >
          <path d="M7 7h11l-3-3" />
          <path d="M17 17H6l3 3" />
        </svg>
      </button>

      {erro && (
        <p role="alert" className="text-xs font-semibold text-destaque">
          {t("erro")}
        </p>
      )}
    </div>
  );
}
