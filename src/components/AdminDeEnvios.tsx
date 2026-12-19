import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehAdmin } from "@/lib/admin";
import { ANDAMENTOS } from "@/lib/envios";
import { prisma } from "@/lib/prisma";
import { RespostaDoEnvio } from "./RespostaDoEnvio";
import { arroba } from "@/lib/arroba";

export async function AdminDeEnvios({
  searchParams,
}: {
  searchParams: Promise<{ andamento?: string | string[] }>;
}) {
  if (!(await ehAdmin())) notFound();
  const [t, format, { andamento: pedido }] = await Promise.all([
    getTranslations("Envios"),
    getFormatter(),
    searchParams,
  ]);
  const andamento = ANDAMENTOS.find((nome) => nome === pedido) ?? "NEW";
  // Sugestões para o campo de versão
  const versoes = await prisma.siteUpdate.findMany({
    orderBy: { id: "desc" },
    take: 10,
    select: { id: true, version: true },
  });
  const envios = await prisma.feedback.findMany({
    where: { status: andamento },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { name: true, username: true } },
      _count: { select: { votes: true } },
    },
  });

  return (
    <>
      <nav className="flex gap-2 overflow-x-auto">
        {ANDAMENTOS.map((nome) => (
          <Link
            key={nome}
            href={`/admin/envios?andamento=${nome}`}
            aria-current={andamento === nome ? "page" : undefined}
            className={`inline-flex h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold md:h-9 ${
              andamento === nome
                ? "border border-transparent bg-texto text-fundo"
                : "vidro border border-luz text-texto-suave hover:text-texto"
            }`}
          >
            {t(`andamento.${nome}`)}
          </Link>
        ))}
      </nav>

      {envios.length === 0 && (
        <p className="vidro rounded-[20px] border border-luz p-5 text-sm text-texto-suave">
          {t("semEnvios")}
        </p>
      )}

      <datalist id="versoes-publicadas">
        {versoes.map((item) => (
          <option key={item.id} value={item.version} />
        ))}
      </datalist>

      <ul className="flex flex-col gap-3">
        {envios.map((envio) => (
          <li
            key={envio.id}
            className="flex flex-col gap-3 vidro rounded-[20px] border border-luz p-4"
          >
            <p className="flex flex-wrap gap-x-2 text-xs text-texto-suave">
              <span className="font-bold text-primaria-clara">
                {t(`tipo.${envio.type}`)}
              </span>
              {envio.user.username ? (
                <Link
                  href={`/u/${envio.user.username}`}
                  className="font-semibold hover:underline"
                >
                  · {arroba(envio.user)}
                </Link>
              ) : (
                <span>· {arroba(envio.user)}</span>
              )}
              <span>
                ·{" "}
                {format.dateTime(envio.createdAt, {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <span>
                ·{" "}
                {envio.isPublic
                  ? t("apoios", { total: envio._count.votes })
                  : t("privado")}
              </span>
            </p>
            <p className="text-sm break-words whitespace-pre-wrap">
              {envio.body}
            </p>
            {envio.page && (
              <p className="text-xs break-words text-texto-suave">
                {t("pagina", { pagina: envio.page })}
              </p>
            )}
            <RespostaDoEnvio
              id={envio.id}
              andamentoAtual={envio.status}
              respostaAtual={envio.reply ?? ""}
              versaoAtual={envio.version ?? ""}
              publico={envio.isPublic}
              oculto={envio.hiddenAt !== null}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
