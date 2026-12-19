"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { definirPapel } from "@/lib/acoes-admin";
import type { Papel } from "./SeloDeCargo";
import { Botao } from "./ui/Botao";
import { classeCampo } from "./ui/estilos";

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
        className={`${classeCampo} font-semibold`}
      >
        <option value="USUARIO">{tCargos("USUARIO")}</option>
        <option value="MODERADOR">{tCargos("MODERADOR")}</option>
        <option value="ADMIN">{tCargos("ADMIN")}</option>
      </select>
      {/* Só grava ao clicar em Salvar, para não mudar um cargo sem querer */}
      <Botao
        variante="primario"
        onClick={salvar}
        disabled={pendente || escolhido === papel}
      >
        {pendente ? t("salvando") : t("salvar")}
      </Botao>
      {erro && (
        <p role="alert" className="text-xs font-semibold text-perigo">
          {t("erroCargo")}
        </p>
      )}
    </div>
  );
}
