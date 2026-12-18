"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { atualizarCatalogoGacha } from "@/lib/acoes-admin";

const JOGOS = [
  { jogo: "GENSHIN", nome: "Genshin Impact" },
  { jogo: "HSR", nome: "Honkai: Star Rail" },
  { jogo: "ZZZ", nome: "Zenless Zone Zero" },
  { jogo: "WUWA", nome: "Wuthering Waves" },
] as const;

export function AtualizarCatalogo() {
  const t = useTranslations("Admin");
  const [mensagens, setMensagens] = useState<Record<string, string>>({});
  const [rodando, setRodando] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function atualizar(jogo: "GENSHIN" | "HSR" | "ZZZ" | "WUWA") {
    setRodando(jogo);
    setMensagens((antes) => ({ ...antes, [jogo]: "" }));
    iniciar(async () => {
      let texto = t("erro");
      try {
        const resposta = await atualizarCatalogoGacha(jogo);
        if (resposta.ok) {
          const { novos, atualizados, semIcone } = resposta.resultado;
          texto = t("resultado", {
            novos,
            atualizados,
            semIcone: semIcone.length,
          });
        }
      } catch {
        // Queda de conexão ou tempo esgotado: fica a mensagem de erro
      }
      setMensagens((antes) => ({ ...antes, [jogo]: texto }));
      setRodando(null);
    });
  }

  return (
    <ul className="flex flex-col gap-3">
      {JOGOS.map(({ jogo, nome }) => (
        <li
          key={jogo}
          className="flex flex-col gap-3 rounded-2xl bg-cartao-2 p-4 md:flex-row md:items-center md:justify-between"
        >
          <span className="flex min-w-0 flex-col gap-1">
            <span className="font-semibold">{nome}</span>
            <span role="status" className="text-sm text-texto-suave">
              {rodando === jogo ? t("atualizando") : mensagens[jogo]}
            </span>
          </span>
          <button
            type="button"
            onClick={() => atualizar(jogo)}
            disabled={pendente}
            className="min-h-11 shrink-0 rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria disabled:opacity-60"
          >
            {t("atualizar")}
          </button>
        </li>
      ))}
    </ul>
  );
}
