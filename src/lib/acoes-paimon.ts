"use server";

import { revalidatePath } from "next/cache";
import { importarArquivoPaimon, type ErroDoArquivo } from "./importacao-paimon";
import { TAMANHO_MAXIMO_DO_PAIMON } from "./paimon-arquivo";
import { obterSessao } from "./sessao";

export type ResultadoDoPaimon =
  | { ok: true; novos: number; cobertos: number }
  | { ok: false; erro: ErroDoArquivo | "grande" | "geral"; detalhe?: string };

// Importa o JSON do paimon.moe para uma conta de Genshin da própria pessoa
export async function importarDoPaimon(
  accountId: number,
  texto: string,
): Promise<ResultadoDoPaimon> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "geral" };
  if (!Number.isInteger(accountId) || typeof texto !== "string") {
    return { ok: false, erro: "geral" };
  }
  if (texto.length > TAMANHO_MAXIMO_DO_PAIMON) {
    return { ok: false, erro: "grande" };
  }

  // A função confere se a conta é desta pessoa e se o UID bate com o do arquivo
  const resultado = await importarArquivoPaimon({
    userId: sessao.user.id,
    accountId,
    texto,
    simular: false,
  });
  if (!resultado.ok) {
    return { ok: false, erro: resultado.erro, detalhe: resultado.detalhe };
  }

  revalidatePath("/", "layout");
  return { ok: true, novos: resultado.novos, cobertos: resultado.jaCobertos };
}
