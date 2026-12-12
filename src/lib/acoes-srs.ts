"use server";

import { revalidatePath } from "next/cache";
import { buscarItensDoHsr } from "./nomes-hsr";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";
import { lerCsvDoStarRailStation } from "./srs-csv";

const TAMANHO_DO_LOTE = 1000;

export type ResultadoDoSrs =
  | { ok: true; novos: number; conhecidos: number; ignorados: number }
  | { ok: false; erro: "grande" | "arquivo" | "catalogo" | "geral" };

// Importa o CSV do Star Rail Station para uma conta de HSR da própria pessoa
export async function importarCsvDoStarRailStation(
  accountId: number,
  texto: string,
): Promise<ResultadoDoSrs> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "geral" };
  if (!Number.isInteger(accountId) || typeof texto !== "string") {
    return { ok: false, erro: "geral" };
  }

  // O userId no where impede importar para a conta de outra pessoa
  const conta = await prisma.gachaAccount.findFirst({
    where: { id: accountId, userId: sessao.user.id, game: "HSR" },
    select: { id: true },
  });
  if (!conta) return { ok: false, erro: "geral" };

  const lido = lerCsvDoStarRailStation(texto);
  if (!lido.ok) {
    return {
      ok: false,
      erro: lido.erro === "arquivo-grande" ? "grande" : "arquivo",
    };
  }

  let itens: Awaited<ReturnType<typeof buscarItensDoHsr>>;
  try {
    itens = await buscarItensDoHsr();
  } catch {
    // Sem os nomes não dá para mostrar os itens: melhor não gravar nada
    return { ok: false, erro: "catalogo" };
  }

  // skipDuplicates + @@unique([accountId, recordId]): importar de novo não duplica
  let novos = 0;
  for (let inicio = 0; inicio < lido.saltos.length; inicio += TAMANHO_DO_LOTE) {
    const lote = lido.saltos.slice(inicio, inicio + TAMANHO_DO_LOTE);
    const gravados = await prisma.gachaPull.createMany({
      data: lote.map((salto) => ({
        accountId: conta.id,
        ...salto,
        name: itens.get(salto.itemId)?.name ?? null,
        itemType: itens.get(salto.itemId)?.itemType ?? null,
      })),
      skipDuplicates: true,
    });
    novos += gravados.count;
  }

  await prisma.gachaAccount.update({
    where: { id: conta.id },
    data: { historyImportedAt: new Date() },
  });
  revalidatePath("/", "layout");

  return {
    ok: true,
    novos,
    conhecidos: lido.saltos.length - novos,
    ignorados: lido.ignorados,
  };
}
