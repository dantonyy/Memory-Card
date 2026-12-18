"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { atualizarCatalogoGacha } from "@/lib/acoes-admin";
import { Botao } from "./ui/Botao";

const JOGOS = [
  { jogo: "GENSHIN", nome: "Genshin Impact" },
  { jogo: "HSR", nome: "Honkai: Star Rail" },
  { jogo: "ZZZ", nome: "Zenless Zone Zero" },
  { jogo: "WUWA", nome: "Wuthering Waves" },
] as const;

// Um botão só: atualiza os jogos um depois do outro (cada um é um pedido separado,
// para nenhum passar do tempo limite) e mostra o andamento de cada um.
export function AtualizarCatalogo() {
  const t = useTranslations("Admin");
  const [mensagens, setMensagens] = useState<Record<string, string>>({});
  const [rodando, setRodando] = useState<string | null>(null);
  const [fila, setFila] = useState<string[]>([]);
  const [pendente, iniciar] = useTransition();

  function atualizarTudo() {
    setMensagens({});
    setFila(JOGOS.map((j) => j.jogo));
    iniciar(async () => {
      for (const { jogo } of JOGOS) {
        setRodando(jogo);
        setFila((antes) => antes.filter((j) => j !== jogo));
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
          // Queda de conexão ou tempo esgotado: fica a mensagem de erro e segue o próximo
        }
        setMensagens((antes) => ({ ...antes, [jogo]: texto }));
      }
      setRodando(null);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {JOGOS.map(({ jogo, nome }) => (
          <li
            key={jogo}
            className="flex flex-col gap-1 rounded-2xl border border-white/[.07] bg-white/[.04] p-4"
          >
            <span className="font-semibold">{nome}</span>
            <span role="status" className="text-sm text-texto-suave">
              {rodando === jogo
                ? t("atualizando")
                : fila.includes(jogo)
                  ? t("naFila")
                  : mensagens[jogo]}
            </span>
          </li>
        ))}
      </ul>
      <div>
        <Botao variante="primario" onClick={atualizarTudo} disabled={pendente}>
          {pendente ? t("atualizando") : t("atualizarTudo")}
        </Botao>
      </div>
    </div>
  );
}
