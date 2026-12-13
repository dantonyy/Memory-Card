import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { HorasJogadas } from "./HorasJogadas";
import { NotaEmEstrelas } from "./NotaEmEstrelas";
import { RemoverDaBiblioteca } from "./RemoverDaBiblioteca";
import { SeletorStatus } from "./SeletorStatus";

export async function AcaoBiblioteca({ gameId }: { gameId: number }) {
  const t = await getTranslations("Jogo");
  const sessao = await obterSessao();

  if (!sessao) {
    return (
      <p className="text-sm text-texto-suave">
        {t("entrarParaAdicionar")}{" "}
        <Link
          href="/entrar"
          className="font-semibold text-primaria-clara underline"
        >
          {t("entrar")}
        </Link>
      </p>
    );
  }

  const entrada = await prisma.libraryEntry.findUnique({
    where: { userId_gameId: { userId: sessao.user.id, gameId } },
    select: {
      status: true,
      rating: true,
      minutesPlayed: true,
      playtimeSource: true,
      playtimeIsEstimate: true,
      verifiedMinutes: true,
    },
  });

  return (
    <div className="flex flex-col gap-5">
      {/* A key recria o seletor quando o status muda no servidor (ex.: ao remover) */}
      <SeletorStatus
        key={entrada?.status ?? "fora"}
        gameId={gameId}
        statusInicial={entrada?.status ?? null}
      />

      {/* Nota e horas só aparecem depois que o jogo tem um status */}
      {entrada && (
        <>
          <NotaEmEstrelas gameId={gameId} notaInicial={entrada.rating} />
          <HorasJogadas
            gameId={gameId}
            minutosIniciais={entrada.minutesPlayed}
            viaSteam={
              entrada.playtimeSource === "STEAM" && entrada.minutesPlayed > 0
            }
            estimativaInicial={entrada.playtimeIsEstimate}
            minutosVerificados={entrada.verifiedMinutes}
          />
          <RemoverDaBiblioteca gameId={gameId} />
        </>
      )}
    </div>
  );
}
