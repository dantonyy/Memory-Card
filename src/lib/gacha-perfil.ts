import { lerJogoGacha, type DetalhesGacha, type JogoGacha } from "./gacha";
import { prisma } from "./prisma";

export type ContaGachaDoPerfil = {
  id: number;
  game: JogoGacha;
  uid: string;
  region: string | null;
  source: "ENKA" | "MANUAL";
  nickname: string | null;
  level: number | null;
  details: DetalhesGacha;
  fetchedAt: Date | null;
  // Se a conta aparece no perfil público (o dono sempre vê)
  showOnProfile: boolean;
};

// Contas de gacha de uma pessoa, na ordem dos jogos e depois da data
export async function buscarContasGacha(
  userId: string,
): Promise<ContaGachaDoPerfil[]> {
  const contas = await prisma.gachaAccount.findMany({
    where: { userId },
    orderBy: [{ game: "asc" }, { createdAt: "asc" }],
  });

  return contas.flatMap((conta) => {
    const jogo = lerJogoGacha(conta.game);
    if (!jogo) return [];

    // details foi gravado pelo nosso normalizador; se vier algo estranho, vazio
    const detalhes =
      typeof conta.details === "object" &&
      conta.details !== null &&
      !Array.isArray(conta.details)
        ? (conta.details as DetalhesGacha)
        : {};

    return [
      {
        id: conta.id,
        game: jogo,
        uid: conta.uid,
        region: conta.region,
        source: conta.source,
        nickname: conta.nickname,
        level: conta.level,
        details: detalhes,
        fetchedAt: conta.fetchedAt,
        showOnProfile: conta.showOnProfile,
      },
    ];
  });
}
