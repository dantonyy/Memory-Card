import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CadeadoDePrivacidade } from "@/components/CadeadoDePrivacidade";
import { DetalhesGachaGenshin } from "@/components/DetalhesGachaGenshin";
import { Link } from "@/i18n/navigation";
import { definirPrivacidadeDoHistorico } from "@/lib/acoes-privacidade-gacha";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { buscarAcessoAoPerfil } from "@/lib/acesso-ao-perfil";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

export async function EstatisticasGacha({
  params,
}: {
  params: Promise<{ usuario: string; jogo: string }>;
}) {
  const { usuario, jogo } = await params;
  // Por enquanto só o Genshin, o HSR e o ZZZ têm importador e cálculos
  const codigoDoJogo =
    jogo === "genshin"
      ? "GENSHIN"
      : jogo === "hsr"
        ? "HSR"
        : jogo === "zzz"
          ? "ZZZ"
          : null;
  if (!codigoDoJogo) notFound();

  const [t, sessao] = await Promise.all([
    getTranslations("GachaEstatisticas"),
    obterSessao(),
  ]);

  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true, profilePublic: true },
  });
  if (!dono) notFound();

  // Perfil privado: quem não foi aceito não vê nem as estatísticas
  const acesso = await buscarAcessoAoPerfil(dono, sessao?.user.id ?? null);
  if (!acesso.pode) notFound();

  const souEu = sessao?.user.id === dono.id;

  // A conta do jogo com histórico mais recente (ou a mais antiga, se nenhuma tem)
  const conta = await prisma.gachaAccount.findFirst({
    where: { userId: dono.id, game: codigoDoJogo },
    orderBy: [
      { historyImportedAt: { sort: "desc", nulls: "last" } },
      { createdAt: "asc" },
    ],
    select: {
      id: true,
      uid: true,
      nickname: true,
      historyPublic: true,
    },
  });
  // Visitante só vê se o dono tornou o histórico público (senão nem revela que existe)
  if (!conta || (!souEu && !conta.historyPublic)) notFound();

  const quantosDesejos = await prisma.gachaPull.count({
    where: { accountId: conta.id },
  });

  const cabecalho = (
    <header className="flex min-w-0 flex-col gap-3 rounded-cartao bg-cartao p-4 md:p-6">
      <h1 className="font-display text-2xl font-bold">{t("titulo")}</h1>
      <p className="text-sm text-texto-suave">
        {t("subtitulo", {
          jogo: NOME_DO_JOGO[codigoDoJogo],
          conta: conta.nickname ?? conta.uid,
        })}
      </p>
      {souEu && (
        <>
          <p className="text-xs text-texto-suave">
            {conta.historyPublic ? t("avisoPublico") : t("avisoPrivado")}
          </p>
          <CadeadoDePrivacidade
            publico={conta.historyPublic}
            acao={definirPrivacidadeDoHistorico.bind(null, conta.id)}
            rotulo={NOME_DO_JOGO[codigoDoJogo]}
          />
        </>
      )}
      <Link
        href={`/u/${usuario}?aba=estatisticas&jogo=${jogo}`}
        className="flex min-h-11 items-center text-sm font-semibold text-primaria-clara hover:underline"
      >
        {`← ${t("voltar")}`}
      </Link>
    </header>
  );

  // Computador: informações da conta na lateral, histórico à direita
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
      {cabecalho}
      <div className="flex min-w-0 flex-col gap-6">
        {quantosDesejos === 0 ? (
          <p className="rounded-cartao bg-cartao p-5 text-sm text-texto-suave">
            {souEu
              ? `${t("semHistorico")} ${t("semHistoricoDono")}`
              : t("semHistorico")}
          </p>
        ) : (
          <DetalhesGachaGenshin contaId={conta.id} jogo={codigoDoJogo} />
        )}
      </div>
    </div>
  );
}
