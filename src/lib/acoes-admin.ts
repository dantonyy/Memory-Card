"use server";

import { ehAdmin } from "@/lib/admin";
import {
  sincronizarCatalogoGenshin,
  sincronizarCatalogoHsr,
  type ResultadoDaSincronia,
} from "@/lib/sincronizar-catalogo-gacha";

// Toda Server Action pode ser chamada direto pelo navegador, então cada uma
// confere a permissão por conta própria, mesmo que o botão só apareça na /admin.
export async function atualizarCatalogoGacha(
  jogo: "GENSHIN" | "HSR",
): Promise<{ ok: true; resultado: ResultadoDaSincronia } | { ok: false }> {
  if (!(await ehAdmin())) return { ok: false };
  if (jogo !== "GENSHIN" && jogo !== "HSR") return { ok: false };

  try {
    const resultado =
      jogo === "GENSHIN"
        ? await sincronizarCatalogoGenshin()
        : await sincronizarCatalogoHsr();
    return { ok: true, resultado };
  } catch (erro) {
    console.error("Falha ao atualizar o catálogo", jogo, erro);
    return { ok: false };
  }
}

// Só para o menu decidir se mostra o link (a página confere de novo)
export async function souAdmin(): Promise<boolean> {
  return ehAdmin();
}
