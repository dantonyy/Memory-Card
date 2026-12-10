import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { BotaoAtualizarNomeDoDiscord } from "./BotaoAtualizarNomeDoDiscord";
import { BotaoDesvincular } from "./BotaoDesvincular";
import { BotaoImportarSteam } from "./BotaoImportarSteam";
import { BotaoVincularDiscord } from "./BotaoVincularDiscord";

// Resultado da volta da Steam (vem na URL) e a chave da mensagem de cada um
const CHAVES_DO_RESULTADO = {
  ok: "ok",
  erro: "erro",
  "em-uso": "emUso",
} as const;

export async function Conexoes({
  searchParams,
}: {
  searchParams: Promise<{ steam?: string; error?: string }>;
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

  const { steam, error: erroDaUrl } = await searchParams;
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
    <div className="flex flex-col gap-4">
      {chaveResultado && (
        <p
          role="status"
          className={`rounded-cartao p-4 text-sm font-semibold ${
            chaveResultado === "ok"
              ? "bg-menta text-tinta"
              : "bg-destaque text-tinta"
          }`}
        >
          {t(`resultado.${chaveResultado}`)}
        </p>
      )}

      {erroDaUrl && (
        <p
          role="alert"
          className="rounded-cartao bg-destaque p-4 text-sm font-semibold text-tinta"
        >
          {t("erroDiscord")}
        </p>
      )}

      {/* Steam */}
      <section
        aria-labelledby="steam-titulo"
        className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 shadow-suave"
      >
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="caixa-pixel flex size-12 shrink-0 items-center justify-center overflow-hidden bg-cartao-2 font-display text-xl"
          >
            {conta?.avatarUrl ? (
              // Foto vinda da Steam; imagem comum para não depender de configuração de domínio
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={conta.avatarUrl}
                alt=""
                width={48}
                height={48}
                className="size-12 object-cover"
              />
            ) : (
              "S"
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 id="steam-titulo" className="font-display text-xl leading-none">
              Steam
            </h2>
            <p className="mt-1 truncate text-sm text-texto-suave">
              {conta
                ? (conta.displayName ?? conta.externalId)
                : t("steamDescricao")}
            </p>
          </div>

          {conta && (
            <span className="shrink-0 rounded-full bg-primaria px-3 py-1 text-xs font-bold text-sobre-primaria">
              {t("vinculada")}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Link comum (não o Link do Next): leva para uma rota de API que redireciona para a Steam */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/steam/vincular"
            className="flex h-10 items-center rounded-full bg-primaria px-5 text-sm font-semibold text-sobre-primaria shadow-suave"
          >
            {conta ? t("trocar") : t("vincular")}
          </a>

          {conta && (
            <a
              href={`https://steamcommunity.com/profiles/${conta.externalId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-primaria-clara underline"
            >
              {t("verPerfil")}
            </a>
          )}
        </div>

        {conta && (
          <div className="flex flex-col gap-2 rounded-xl bg-cartao-2 p-3">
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
        className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 shadow-suave"
      >
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="caixa-pixel flex size-12 shrink-0 items-center justify-center bg-cartao-2 font-display text-xl"
          >
            D
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="discord-titulo"
              className="font-display text-xl leading-none"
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
            <span className="shrink-0 rounded-full bg-primaria px-3 py-1 text-xs font-bold text-sobre-primaria">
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

      <p className="text-xs text-texto-suave">{t("maisConexoes")}</p>
    </div>
  );
}
