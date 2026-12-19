import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { ApagarEnvio, BotaoApoiar } from "./BotoesDeEnvio";
import { FormularioDeEnvio } from "./FormularioDeEnvio";
import { MinhasDenuncias } from "./MinhasDenuncias";
import { SeloDeAcatado } from "./SeloDeAcatado";
import { arroba } from "@/lib/arroba";

const ABAS = ["enviar", "meus", "mural", "denuncias"] as const;

export async function FaleConosco({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string | string[] }>;
}) {
  const [t, format, sessao, { aba: pedida }] = await Promise.all([
    getTranslations("Envios"),
    getFormatter(),
    obterSessao(),
    searchParams,
  ]);
  if (!sessao) {
    return (
      <p className="text-sm text-texto-suave">
        {t("entrarParaUsar")}{" "}
        <Link href="/entrar" className="font-semibold text-primaria-clara hover:underline">
          {t("entrar")}
        </Link>
      </p>
    );
  }
  const meuId = sessao.user.id;
  const aba = ABAS.find((nome) => nome === pedida) ?? "enviar";

  const envios =
    aba === "enviar" || aba === "denuncias"
      ? []
      : await prisma.feedback.findMany({
          where:
            aba === "meus"
              ? { userId: meuId }
              : { isPublic: true, hiddenAt: null },
          // No mural, os mais apoiados primeiro
          orderBy:
            aba === "meus"
              ? { createdAt: "desc" }
              : [{ votes: { _count: "desc" } }, { createdAt: "desc" }],
          take: 50,
          include: {
            user: { select: { name: true, username: true } },
            votes: { where: { userId: meuId }, select: { userId: true } },
            _count: { select: { votes: true } },
          },
        });

  return (
    <div className="flex flex-col gap-4">
      <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {ABAS.map((nome) => (
          <Link
            key={nome}
            href={`/fale-conosco?aba=${nome}`}
            aria-current={aba === nome ? "page" : undefined}
            className={`inline-flex h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold md:h-9 ${
              aba === nome
                ? "border border-transparent bg-texto text-fundo shadow-[0_0_18px_color-mix(in_srgb,var(--texto)_35%,transparent)]"
                : "vidro border border-luz text-texto-suave hover:text-texto"
            }`}
          >
            {t(`aba.${nome}`)}
          </Link>
        ))}
      </nav>

      {aba === "enviar" && <FormularioDeEnvio />}
      {aba === "denuncias" && <MinhasDenuncias />}

      {(aba === "meus" || aba === "mural") && envios.length === 0 && (
        <p className="vidro rounded-[20px] border border-luz p-5 text-sm text-texto-suave">
          {t(aba === "meus" ? "semMeus" : "semMural")}
        </p>
      )}

      {envios.length > 0 && (
        <ul className="flex flex-col gap-3">
          {envios.map((envio) => (
            <li
              key={envio.id}
              className={`flex flex-col gap-2 vidro rounded-[20px] border border-luz p-4 md:p-5 ${
                envio.status === "DONE" ? "!border-nota/70" : ""
              }`}
            >
              {envio.status === "DONE" && (
                <SeloDeAcatado tipo={envio.type} versao={envio.version} />
              )}
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-texto-suave">
                <span className="font-bold text-primaria-clara">
                  {t(`tipo.${envio.type}`)}
                </span>
                {envio.status !== "DONE" && (
                  <span>· {t(`andamento.${envio.status}`)}</span>
                )}
                <span>
                  ·{" "}
                  {format.dateTime(envio.createdAt, {
                    day: "2-digit",
                    month: "short",
                  })}
                </span>
                {aba === "mural" && envio.user.username && (
                  <Link
                    href={`/u/${envio.user.username}`}
                    className="font-semibold hover:underline"
                  >
                    · {arroba(envio.user)}
                  </Link>
                )}
                {aba === "meus" && (
                  <span>
                    ·{" "}
                    {t(
                      !envio.isPublic
                        ? "privado"
                        : envio.hiddenAt
                          ? "foraDoMural"
                          : "noMural",
                    )}
                  </span>
                )}
              </p>
              <p className="text-sm break-words whitespace-pre-wrap">
                {envio.body}
              </p>
              {envio.reply && (
                <div className="rounded-2xl border border-white/[.07] bg-white/[.04] p-3">
                  <p className="text-xs font-bold">{t("resposta")}</p>
                  <p className="text-sm break-words whitespace-pre-wrap">
                    {envio.reply}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {aba === "mural" && (
                  <BotaoApoiar
                    id={envio.id}
                    apoiei={envio.votes.length > 0}
                    total={envio._count.votes}
                    meu={envio.userId === meuId}
                  />
                )}
                {aba === "meus" && <ApagarEnvio id={envio.id} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
