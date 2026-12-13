"use client";

import { useOptimistic, useState, useTransition } from "react";
import { definirStatus } from "@/lib/acoes-biblioteca";
import { EVENTO_COMPARTILHAR } from "@/lib/sentimentos";
import type { StatusDaBiblioteca } from "@/lib/biblioteca-lista";
import { SeloDeStatus } from "./SeloDeStatus";

type Opcao = { valor: StatusDaBiblioteca; rotulo: string };

// O selo colorido do cartão, com um <select> invisível por cima: tocar abre a
// lista de status do próprio navegador (no celular, o seletor nativo).
export function SeletorStatusDoCartao({
  gameId,
  status,
  opcoes,
  rotuloDoCampo,
}: {
  gameId: number;
  status: StatusDaBiblioteca;
  opcoes: Opcao[];
  // Texto para leitores de tela (ex.: "Mudar o status de Hades")
  rotuloDoCampo: string;
}) {
  // Mostra o novo status na hora; se o servidor falhar, volta ao anterior
  const [otimista, definirOtimista] = useOptimistic(status);
  const [erro, setErro] = useState(false);
  const [salvando, iniciarSalvamento] = useTransition();

  function trocar(valor: string) {
    const escolhido = opcoes.find((opcao) => opcao.valor === valor)?.valor;
    if (!escolhido || escolhido === otimista) return;

    setErro(false);
    iniciarSalvamento(async () => {
      definirOtimista(escolhido);
      const resultado = await definirStatus(gameId, escolhido);
      if (!resultado.ok) {
        setErro(true);
      } else if (resultado.compartilhar) {
        window.dispatchEvent(
          new CustomEvent(EVENTO_COMPARTILHAR, {
            detail: resultado.compartilhar,
          }),
        );
      }
    });
  }

  const rotulo = opcoes.find((opcao) => opcao.valor === otimista)?.rotulo ?? "";

  return (
    <div
      className={`relative inline-flex rounded-full focus-within:ring-2 focus-within:ring-primaria ${
        erro ? "ring-2 ring-destaque" : ""
      }`}
    >
      <SeloDeStatus status={otimista} rotulo={rotulo} />
      <select
        value={otimista}
        disabled={salvando}
        aria-label={rotuloDoCampo}
        aria-invalid={erro}
        onChange={(evento) => trocar(evento.target.value)}
        className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-wait"
      >
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
    </div>
  );
}
