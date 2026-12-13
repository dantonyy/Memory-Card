"use client";

import { useEffect } from "react";
import { registrarAlcance } from "@/lib/acoes-alcance";
import { codigoDoNavegador } from "@/lib/alcance";

// Conta a visita de quem chegou por um link compartilhado (o "?de=" do endereço).
// Roda no navegador, então robôs de pré-visualização não entram na conta.
export function RegistrarVisita({ postId }: { postId: number }) {
  useEffect(() => {
    const canal = new URLSearchParams(window.location.search).get("de");
    if (!canal) return;
    registrarAlcance(postId, "VISIT", canal, codigoDoNavegador()).catch(
      () => {},
    );
  }, [postId]);

  return null;
}
