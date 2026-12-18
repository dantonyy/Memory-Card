"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";
import {
  lerArquivoDoWuwaTracker,
  montarDesejos,
  TAMANHO_MAXIMO_DO_WUWATRACKER,
} from "./wuwatracker";

const TAMANHO_DO_LOTE = 1000;

export type ResultadoDoWuwaTracker =
  | { ok: true; novos: number; cobertos: number }
  | {
      ok: false;
      erro: "grande" | "arquivo" | "uid" | "horarios" | "geral";
    };

// Importa o JSON do WuWa Tracker para uma conta de Wuthering Waves da própria pessoa.
// O que a importação direta já trouxe (verificado pelo jogo) tem prioridade: entram só
// os desejos de fora da faixa que o banco já cobre em cada banner (mais antigos ou
// mais novos). Os do arquivo ficam como "não verificados" (verified: false).
export async function importarDoWuwaTracker(
  accountId: number,
  texto: string,
): Promise<ResultadoDoWuwaTracker> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "geral" };
  if (!Number.isInteger(accountId) || typeof texto !== "string") {
    return { ok: false, erro: "geral" };
  }
  if (texto.length > TAMANHO_MAXIMO_DO_WUWATRACKER) {
    return { ok: false, erro: "grande" };
  }

  // O userId no where impede importar para a conta de outra pessoa
  const conta = await prisma.gachaAccount.findFirst({
    where: { id: accountId, userId: sessao.user.id, game: "WUWA" },
    select: { id: true, uid: true },
  });
  if (!conta) return { ok: false, erro: "geral" };

  const lido = lerArquivoDoWuwaTracker(texto);
  if (!lido.ok) {
    return {
      ok: false,
      erro: lido.erro === "arquivo-grande" ? "grande" : "arquivo",
    };
  }
  if (lido.uid !== conta.uid) return { ok: false, erro: "uid" };

  const existentes = await prisma.gachaPull.findMany({
    where: { accountId: conta.id },
    select: { recordId: true, bannerType: true, name: true, pulledAt: true },
  });
  const nomePorId = new Map(existentes.map((p) => [p.recordId, p.name]));
  const faixa = new Map<string, { menor: number; maior: number }>();
  for (const p of existentes) {
    const quando = p.pulledAt.getTime();
    const atual = faixa.get(p.bannerType);
    if (!atual) faixa.set(p.bannerType, { menor: quando, maior: quando });
    else {
      if (quando < atual.menor) atual.menor = quando;
      if (quando > atual.maior) atual.maior = quando;
    }
  }

  // Confere os horários contra o que a importação direta já guardou: onde as duas
  // fontes se sobrepõem, o mesmo desejo precisa ter o mesmo id e o mesmo nome.
  // Isso também descobre em que ordem o "group" do arquivo conta os desejos.
  function pontuar(invertido: boolean) {
    let sobrepostos = 0;
    let iguais = 0;
    for (const pull of montarDesejos(lido.ok ? lido.desejos : [], invertido)) {
      const f = faixa.get(pull.bannerType);
      if (!f) continue;
      const quando = pull.pulledAt.getTime();
      if (quando < f.menor || quando > f.maior) continue;
      sobrepostos += 1;
      if (nomePorId.get(pull.recordId) === pull.name) iguais += 1;
    }
    return { sobrepostos, iguais };
  }
  const normal = pontuar(false);
  const invertido = pontuar(true);
  const usarInvertido = invertido.iguais > normal.iguais;
  const melhor = usarInvertido ? invertido : normal;
  // Com poucos desejos em comum não dá para julgar; com bastante, quase todos
  // precisam bater (os que faltam são os feitos depois da importação direta)
  if (melhor.sobrepostos >= 5 && melhor.iguais / melhor.sobrepostos < 0.5) {
    return { ok: false, erro: "horarios" };
  }

  const pulls = montarDesejos(lido.desejos, usarInvertido);
  let cobertos = 0;
  const aGravar = pulls.filter((pull) => {
    const f = faixa.get(pull.bannerType);
    const quando = pull.pulledAt.getTime();
    // Fora da faixa que o banco cobre e ainda não salvo
    const fora = !f || quando < f.menor || quando > f.maior;
    if (!fora || nomePorId.has(pull.recordId)) {
      cobertos += 1;
      return false;
    }
    return true;
  });
  aGravar.sort((a, b) =>
    a.recordId < b.recordId ? -1 : a.recordId > b.recordId ? 1 : 0,
  );

  if (aGravar.length > 0) {
    // Ou entra tudo, ou nada. skipDuplicates + @@unique([accountId, recordId]):
    // importar o mesmo arquivo de novo não duplica.
    await prisma.$transaction(
      async (tx) => {
        for (let i = 0; i < aGravar.length; i += TAMANHO_DO_LOTE) {
          await tx.gachaPull.createMany({
            data: aGravar.slice(i, i + TAMANHO_DO_LOTE).map((pull) => ({
              accountId: conta.id,
              recordId: pull.recordId,
              bannerType: pull.bannerType,
              bannerId: null,
              itemId: pull.itemId,
              name: pull.name,
              itemType: pull.itemType,
              rarity: pull.rarity,
              pulledAt: pull.pulledAt,
              verified: false,
            })),
            skipDuplicates: true,
          });
        }
        await tx.gachaAccount.update({
          where: { id: conta.id },
          data: { historyImportedAt: new Date() },
        });
      },
      { timeout: 60_000 },
    );
  }

  revalidatePath("/", "layout");
  return { ok: true, novos: aGravar.length, cobertos };
}
