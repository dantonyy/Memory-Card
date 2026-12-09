import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { buscarContasGacha } from "@/lib/gacha-perfil";
import { prisma } from "@/lib/prisma";

const classeDoRotulo =
  "text-xs font-bold tracking-wide text-texto-suave uppercase";

type Conexao = {
  chave: string;
  // classe da bolinha de cor (texto completo para o Tailwind enxergar)
  cor: string;
  texto: string;
  visivel: boolean;
};

export async function ConexoesDoPerfil({
  pessoaId,
  souEu,
}: {
  pessoaId: string;
  souEu: boolean;
}) {
  const [t, tGacha, steam, discord, usuario, contas] = await Promise.all([
    getTranslations("PerfilPublico"),
    getTranslations("Gacha"),
    prisma.externalAccount.findUnique({
      where: { userId_provider: { userId: pessoaId, provider: "STEAM" } },
      select: { displayName: true, showOnProfile: true },
    }),
    // O Discord é gerenciado pelo Better Auth: lemos só o id, nunca os tokens
    prisma.account.findFirst({
      where: { userId: pessoaId, providerId: "discord" },
      select: { id: true },
    }),
    prisma.user.findUnique({
      where: { id: pessoaId },
      select: { discordUsername: true, showDiscordOnProfile: true },
    }),
    buscarContasGacha(pessoaId),
  ]);

  const todas: Conexao[] = [];

  if (discord) {
    todas.push({
      chave: "discord",
      cor: "bg-primaria",
      texto: usuario?.discordUsername
        ? `Discord · ${usuario.discordUsername}`
        : "Discord",
      visivel: usuario?.showDiscordOnProfile ?? true,
    });
  }

  if (steam) {
    todas.push({
      chave: "steam",
      cor: "bg-menta",
      texto: steam.displayName ? `Steam · ${steam.displayName}` : "Steam",
      visivel: steam.showOnProfile,
    });
  }

  for (const conta of contas) {
    todas.push({
      chave: `gacha-${conta.id}`,
      cor: "bg-destaque",
      texto: `${NOME_DO_JOGO[conta.game]} · ${tGacha("uid", { uid: conta.uid })}`,
      visivel: conta.showOnProfile,
    });
  }

  // Visitante só vê as visíveis; o dono vê todas (as ocultas vêm marcadas)
  const mostradas = todas.filter((c) => souEu || c.visivel);
  if (mostradas.length === 0) return null;

  const temOculta = souEu && mostradas.some((c) => !c.visivel);

  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden="true" className="h-px bg-cartao-2" />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={classeDoRotulo}>{t("conexoes")}</p>
        {souEu && (
          <Link
            href="/conexoes"
            className="text-sm font-semibold text-primaria"
          >
            {t("gerenciar")}
          </Link>
        )}
      </div>

      <ul className="flex flex-wrap gap-2">
        {mostradas.map((conexao) => (
          <li
            key={conexao.chave}
            className="flex items-center gap-2 rounded-full bg-cartao-2 px-3 py-1.5 text-sm font-semibold"
          >
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full ${conexao.cor}`}
            />
            {conexao.texto}
            {!conexao.visivel && (
              <span className="text-xs font-normal text-texto-suave">
                ({t("oculta")})
              </span>
            )}
          </li>
        ))}
      </ul>

      {temOculta && (
        <p className="text-xs text-texto-suave">{t("ajudaOculta")}</p>
      )}
    </div>
  );
}
