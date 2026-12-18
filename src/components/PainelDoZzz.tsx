import { getTranslations } from "next-intl/server";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { ImportadorDeHistorico } from "./ImportadorDeHistorico";
import { SemHistoricoDoGenshin } from "./SemHistoricoDoGenshin";

// Canais do ZZZ (gacha_type da HoYoverse), na ordem em que aparecem na tela
const ORDEM_DOS_CANAIS = ["2", "3", "1", "5"] as const;

// Painel provisório do Zenless Zone Zero: mostra o que foi importado, por canal.
// Pity e 50/50 entram depois, quando as regras do jogo estiverem conferidas.
// Só o dono vê por enquanto (o histórico público do ZZZ ainda não existe).
export async function PainelDoZzz({
  params,
}: {
  params: Promise<{ usuario: string }>;
}) {
  const { usuario } = await params;
  const [t, sessao] = await Promise.all([
    getTranslations("PainelZzz"),
    obterSessao(),
  ]);

  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true },
  });
  if (!dono || sessao?.user.id !== dono.id) return null;

  const conta = await prisma.gachaAccount.findFirst({
    where: { userId: dono.id, game: "ZZZ" },
    orderBy: [
      { historyImportedAt: { sort: "desc", nulls: "last" } },
      { createdAt: "asc" },
    ],
    select: { id: true },
  });
  if (!conta) return null;

  // Quantos sinais de cada raridade em cada canal (rarity: 5 = S, 4 = A, 3 = B)
  const grupos = await prisma.gachaPull.groupBy({
    by: ["bannerType", "rarity"],
    where: { accountId: conta.id },
    _count: { _all: true },
  });

  if (grupos.length === 0) {
    return (
      <SemHistoricoDoGenshin
        accountId={conta.id}
        jogo={NOME_DO_JOGO.ZZZ}
        codigoDoJogo="ZZZ"
      />
    );
  }

  const porCanal = new Map<
    string,
    { total: number; s: number; a: number; b: number }
  >();
  for (const grupo of grupos) {
    const linha = porCanal.get(grupo.bannerType) ?? {
      total: 0,
      s: 0,
      a: 0,
      b: 0,
    };
    const quantos = grupo._count._all;
    linha.total += quantos;
    if (grupo.rarity === 5) linha.s += quantos;
    else if (grupo.rarity === 4) linha.a += quantos;
    else linha.b += quantos;
    porCanal.set(grupo.bannerType, linha);
  }

  function nomeDoCanal(canal: string): string {
    switch (canal) {
      case "2":
        return t("canalExclusivo");
      case "3":
        return t("canalWEngine");
      case "1":
        return t("canalPadrao");
      default:
        return t("canalBangboo");
    }
  }

  const canais = ORDEM_DOS_CANAIS.filter((canal) => porCanal.has(canal));

  return (
    <div className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 shadow-suave md:p-6">
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-lg font-bold">{t("titulo")}</h3>
        <p className="text-sm text-texto-suave">{t("subtitulo")}</p>
      </div>

      <ul className="grid gap-3 md:grid-cols-2">
        {canais.map((canal) => {
          const dados = porCanal.get(canal);
          if (!dados) return null;
          return (
            <li
              key={canal}
              className="flex flex-col gap-2 rounded-2xl bg-cartao-2 p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="font-display text-base font-bold">
                  {nomeDoCanal(canal)}
                </h4>
                <span className="text-sm text-texto-suave">
                  {t("sinais", { count: dados.total })}
                </span>
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <dt className="text-xs font-bold tracking-wide text-texto-suave uppercase">
                    {t("rankS")}
                  </dt>
                  <dd className="font-display text-xl font-bold tabular-nums">
                    {dados.s}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold tracking-wide text-texto-suave uppercase">
                    {t("rankA")}
                  </dt>
                  <dd className="font-display text-xl font-bold tabular-nums">
                    {dados.a}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold tracking-wide text-texto-suave uppercase">
                    {t("rankB")}
                  </dt>
                  <dd className="font-display text-xl font-bold tabular-nums">
                    {dados.b}
                  </dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>

      <p className="text-xs text-texto-suave">{t("aviso")}</p>

      <ImportadorDeHistorico accountId={conta.id} jogo="ZZZ" />
    </div>
  );
}
