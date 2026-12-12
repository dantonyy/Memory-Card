"use client";

import { useEffect } from "react";
import { authClient } from "@/lib/auth-client";
import { marcarPresenca } from "@/lib/acoes-presenca";

const CHAVE = "presenca-marcada-em";
const UMA_HORA_EM_MS = 60 * 60 * 1000;

// Não desenha nada na tela: avisa o servidor que a pessoa logada está usando o site
// (para as estatísticas de usuários ativos). No máximo 1 aviso por hora em cada aba.
export function MarcarPresenca() {
  const { data: sessao } = authClient.useSession();
  const userId = sessao?.user.id;

  useEffect(() => {
    if (!userId) return;

    try {
      const ultima = Number(sessionStorage.getItem(CHAVE)) || 0;
      if (Date.now() - ultima < UMA_HORA_EM_MS) return;
      sessionStorage.setItem(CHAVE, String(Date.now()));
    } catch {
      // sem sessionStorage: avisa mesmo assim (o servidor também limita a 1 por hora)
    }

    void marcarPresenca();
  }, [userId]);

  return null;
}
