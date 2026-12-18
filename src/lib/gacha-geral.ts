import { carregarDadosGacha } from "./gacha-resumo-genshin";
import { JOGOS_COM_HISTORICO, type JogoComHistorico } from "./gacha-regras";
import { prisma } from "./prisma";

// Jogos que entram nos números gerais de gacha: a lista única fica em gacha-regras.ts
export { JOGOS_COM_HISTORICO };

export type ContaComHistorico = {
  id: number;
  game: JogoComHistorico;
  historyPublic: boolean;
};

// Contas da pessoa que já têm algum desejo importado
export async function buscarContasComHistorico(
  userId: string,
): Promise<ContaComHistorico[]> {
  const contas = await prisma.gachaAccount.findMany({
    where: {
      userId,
      game: { in: JOGOS_COM_HISTORICO },
      pulls: { some: {} },
    },
    select: { id: true, game: true, historyPublic: true },
  });
  return contas as ContaComHistorico[];
}

// Soma as contas recebidas. Quem chama decide quais entram (privacidade).
// A média só conta os desejos até o último 5★ de cada banner: o pity em
// andamento ainda não terminou.
export async function calcularNumerosGerais(contas: ContaComHistorico[]) {
  const dados = await Promise.all(
    contas.map((conta) => carregarDadosGacha(conta.game, conta.id)),
  );

  let total = 0;
  let cincos = 0;
  let desejosAteOsCincos = 0;
  for (const conta of dados) {
    if (!conta) continue;
    total += conta.estatisticas.total;
    for (const banner of conta.estatisticas.porBanner) {
      if (banner.mediaPorCinco === null) continue;
      cincos += banner.cinco;
      desejosAteOsCincos += banner.mediaPorCinco * banner.cinco;
    }
  }

  return { total, media: cincos > 0 ? desejosAteOsCincos / cincos : null };
}
