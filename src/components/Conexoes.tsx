import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { BotaoAtualizarNomeDoDiscord } from "./BotaoAtualizarNomeDoDiscord";
import { BotaoDesvincular } from "./BotaoDesvincular";
import { BotaoImportarSteam } from "./BotaoImportarSteam";
import { BotaoVincularDiscord } from "./BotaoVincularDiscord";
import { BotaoVincularSteam } from "./BotaoVincularSteam";
import { IconeDoServico } from "./IconeDoServico";
import { AvisoDoResultado } from "./AvisoDoResultado";

// Resultado da volta da Steam (vem na URL) e a chave da mensagem de cada um
const CHAVES_DO_RESULTADO = {
  ok: "ok",
  erro: "erro",
  "em-uso": "emUso",
} as const;

export async function Conexoes({
  searchParams,
}: {
  searchParams: Promise<{ steam?: string; discord?: string; error?: string }>;
}) {
  const t = await getTranslations("Conexoes");
  const format = await getFormatter();
  const sessao = await obterSessao();

  if (!sessao) {
    return (
      <p className="text-sm text-texto-suave">
        {t("precisaEntrar")}{" "}
        <Link
          href="/entrar"
          className="font-semibold text-primaria-clara underline"
        >
          {t("entrar")}
        </Link>
      </p>
    );
  }

  const { steam, discord: discordNaUrl, error: erroDaUrl } =
    await searchParams;
  const chaveResultado =
    steam && steam in CHAVES_DO_RESULTADO
      ? CHAVES_DO_RESULTADO[steam as keyof typeof CHAVES_DO_RESULTADO]
      : null;

  const userId = sessao.user.id;
  const [conta, discord, usuario] = await Promise.all([
    prisma.externalAccount.findUnique({
      where: { userId_provider: { userId, provider: "STEAM" } },
      select: {
        displayName: true,
        avatarUrl: true,
        externalId: true,
        lastSyncedAt: true,
      },
    }),
    // O Discord é gerenciado pelo Better Auth (tabela account)
    prisma.account.findFirst({
      where: { userId, providerId: "discord" },
      select: { id: true },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { discordUsername: true },
    }),
  ]);

  return (
    <div className="grid gap-[18px] md:grid-cols-2 md:items-start">
      {/* Resultado da volta da Steam/Discord, mostrado como aviso no topo da tela */}
      <AvisoDoResultado
        steam={chaveResultado}
        erroDiscord={Boolean(erroDaUrl)}
        discordOk={discordNaUrl === "ok" && !erroDaUrl}
      />

      {/* Steam */}
      <section
        aria-labelledby="steam-titulo"
        className="vidro rounded-[20px] border border-luz p-4 md:p-5 flex flex-col gap-4"
      >
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[13px] bg-white/10 font-display text-xl"
          >
            {conta?.avatarUrl ? (
              // Foto vinda da Steam; imagem comum para não depender de configuração de domínio
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={conta.avatarUrl}
                alt=""
                width={44}
                height={44}
                className="size-11 object-cover"
              />
            ) : (
              <IconeDoServico servico="steam" altura={28} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 id="steam-titulo" className="font-display text-lg leading-none">
              Steam
            </h2>
            <p className="mt-1 truncate text-sm text-texto-suave">
              {conta
                ? (conta.displayName ?? conta.externalId)
                : t("steamDescricao")}
            </p>
          </div>

          {conta && (
            <span className="shrink-0 rounded-full border border-primaria-clara/30 bg-primaria/20 px-2.5 py-0.5 text-[11px] font-bold text-nota">
              {t("vinculada")}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <BotaoVincularSteam trocar={Boolean(conta)} />

          {conta && (
            <a
              href={`https://steamcommunity.com/profiles/${conta.externalId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-primaria-clara hover:underline"
            >
              {t("verPerfil")}
            </a>
          )}
        </div>

        {conta && (
          <div className="flex flex-col gap-2 rounded-2xl border border-white/[.07] bg-white/[.04] p-3.5">
            <BotaoImportarSteam />
            <p className="text-xs text-texto-suave">
              {conta.lastSyncedAt
                ? t("ultimaImportacao", {
                    data: format.dateTime(conta.lastSyncedAt, {
                      dateStyle: "short",
                      timeStyle: "short",
                    }),
                  })
                : t("nuncaImportou")}
            </p>
          </div>
        )}

        {conta && <BotaoDesvincular provedor="steam" />}
      </section>

      {/* Discord */}
      <section
        aria-labelledby="discord-titulo"
        className="vidro rounded-[20px] border border-luz p-4 md:p-5 flex flex-col gap-4"
      >
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-[13px] bg-white/10 font-display text-xl"
          >
            <IconeDoServico servico="discord" altura={26} />
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="discord-titulo"
              className="font-display text-lg leading-none"
            >
              Discord
            </h2>
            <p className="mt-1 truncate text-sm text-texto-suave">
              {discord
                ? (usuario?.discordUsername ?? t("discordVinculadaDescricao"))
                : t("discordDescricao")}
            </p>
          </div>

          {discord && (
            <span className="shrink-0 rounded-full border border-primaria-clara/30 bg-primaria/20 px-2.5 py-0.5 text-[11px] font-bold text-nota">
              {t("vinculada")}
            </span>
          )}
        </div>

        {discord && (
          <BotaoAtualizarNomeDoDiscord
            temNome={Boolean(usuario?.discordUsername)}
          />
        )}

        {discord ? (
          <BotaoDesvincular provedor="discord" />
        ) : (
          <BotaoVincularDiscord />
        )}
      </section>

      <p className="text-xs text-texto-suave md:col-span-2">
        {t("maisConexoes")}
      </p>
    </div>
  );
}
