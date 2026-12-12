"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { definirPapel } from "@/lib/acoes-admin";
import type { Papel } from "./SeloDeCargo";

export function SeletorDePapel({
  pessoaId,
  nome,
  papel,
}: {
  pessoaId: string;
  nome: string;
  papel: Papel;
}) {
  const t = useTranslations("Admin");
  const tCargos = useTranslations("Cargos");
  const router = useRouter();
  const [escolhido, setEscolhido] = useState<Papel>(papel);
  const [erro, setErro] = useState(false);
  const [pendente, iniciar] = useTransition();

  function salvar() {
    setErro(false);
    iniciar(async () => {
      const resultado = await definirPapel(pessoaId, escolhido);
      if (resultado.ok) {
        router.refresh();
      } else {
        setErro(true);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label={t("cargoDe", { nome })}
        value={escolhido}
        onChange={(evento) => setEscolhido(evento.target.value as Papel)}
        disabled={pendente}
        className="min-h-11 rounded-full border border-borda bg-cartao px-4 text-sm font-semibold text-texto"
      >
        <option value="USUARIO">{tCargos("USUARIO")}</option>
        <option value="MODERADOR">{tCargos("MODERADOR")}</option>
        <option value="ADMIN">{tCargos("ADMIN")}</option>
      </select>
      {/* Só grava ao clicar em Salvar, para não mudar um cargo sem querer */}
      <button
        type="button"
        onClick={salvar}
        disabled={pendente || escolhido === papel}
        className="min-h-11 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria disabled:opacity-60"
      >
        {pendente ? t("salvando") : t("salvar")}
      </button>
      {erro && (
        <p role="alert" className="text-xs font-semibold text-destaque">
          {t("erroCargo")}
        </p>
      )}
    </div>
  );
}
