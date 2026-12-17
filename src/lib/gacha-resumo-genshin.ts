import { cache } from "react";
import {
  buscarDestaquesDosBanners,
  buscarItensPadrao,
} from "./gacha-catalogo";
import { calcularEstatisticas, type ResumoDoBanner } from "./gacha-estatisticas";
import type { JogoComHistorico } from "./gacha-regras";
import { buscarIconesDoCatalogo } from "./gacha-icones";
import { prisma } from "./prisma";

// Carrega e calcula as estatísticas de uma conta (Genshin ou HSR).
// O cache() do React faz vários cards na mesma página dividirem
// uma única consulta ao banco (como um cache por requisição).
export const carregarDadosGacha = cache(
  async (jogo: JogoComHistorico, contaId: number) => {
  const [pulls, itensPadrao, icones, destaques] = await Promise.all([
    prisma.gachaPull.findMany({
      where: { accountId: contaId },
      select: {
        recordId: true,
        bannerType: true,
        bannerId: true,
        itemId: true,
        name: true,
        itemType: true,
        rarity: true,
        pulledAt: true,
      },
    }),
    buscarItensPadrao(jogo),
    buscarIconesDoCatalogo(jogo),
    buscarDestaquesDosBanners(jogo),
  ]);
  if (pulls.length === 0) return null;

  return {
    estatisticas: calcularEstatisticas(jogo, pulls, itensPadrao, destaques),
    icones,
  };
  },
);

// Atalho para o Genshin (usado nos destaques do perfil)
export function carregarDadosDoGenshin(contaId: number) {
  return carregarDadosGacha("GENSHIN", contaId);
}

// 50/50 do banner de personagem (o de arma tem outra regra)
export function resumirCinquenta(personagem: ResumoDoBanner | undefined) {
  const ganhos = personagem?.ganhos5050 ?? 0;
  const perdidos = personagem?.perdidos5050 ?? 0;
  const decididos = ganhos + perdidos;
  const taxa = decididos === 0 ? null : Math.round((ganhos / decididos) * 100);
  return { ganhos, perdidos, taxa };
}

// "Sua sorte": médias do banner de personagem.
// O contador em andamento (pity atual) fica de fora, porque ainda não terminou.
export function calcularSorte(
  personagem: ResumoDoBanner | undefined,
): { media: number; destaque: number | null } | null {
  if (!personagem || personagem.mediaPorCinco === null) return null;

  const cincos = [...personagem.cincoEstrelas].sort(
    (a, b) => a.pulledAt.getTime() - b.pulledAt.getTime(),
  );
  let acumulado = 0;
  let destaques = 0;
  let desejosDosDestaques = 0;
  for (const cinco of cincos) {
    acumulado += cinco.pity;
    // Perdeu o 50/50: o contador segue até o destaque vir
    if (cinco.resultado === "perdeu") continue;
    destaques += 1;
    desejosDosDestaques += acumulado;
    acumulado = 0;
  }
  return {
    media: personagem.mediaPorCinco,
    destaque: destaques > 0 ? desejosDosDestaques / destaques : null,
  };
}
