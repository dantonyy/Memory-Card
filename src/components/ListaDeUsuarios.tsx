import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { AcoesDoUsuario } from "./AcoesDoUsuario";
import { Avatar } from "./Avatar";
import { SeloDeCargo } from "./SeloDeCargo";
import { arroba } from "@/lib/arroba";

export async function ListaDeUsuarios({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string | string[] }>;
}) {
  if (!(await ehAdmin())) notFound();
  const [t, format, sessao, parametros] = await Promise.all([
    getTranslations("Usuarios"),
    getFormatter(),
    obterSessao(),
    searchParams,
  ]);
  const busca = (typeof parametros.busca === "string" ? parametros.busca : "")
    .trim()
    .replace(/^@/, "")
    .slice(0, 80);

  const where = busca
    ? {
        OR: [
          { name: { contains: busca, mode: "insensitive" as const } },
          { username: { contains: busca.toLowerCase() } },
          { email: { contains: busca.toLowerCase() } },
        ],
      }
    : {};
  const [total, pessoas, registros] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        name: true,
        username: true,
        displayUsername: true,
        email: true,
        image: true,
        bordaDoAvatar: true,
        papel: true,
        blockedAt: true,
        createdAt: true,
        lastSeenAt: true,
        accounts: { select: { providerId: true } },
      },
    }),
    prisma.adminLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  const data = (valor: Date) =>
    format.dateTime(valor, {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "America/Sao_Paulo",
    });

  return (
    <>
      <section className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 md:p-6">
        <form method="get" className="flex flex-col gap-2 sm:flex-row">
          <input
            type="search"
            name="busca"
            defaultValue={busca}
            aria-label={t("buscar")}
            placeholder={t("buscarDica")}
            className="min-h-11 w-full min-w-0 rounded-full border border-borda bg-cartao-2 px-5 text-sm text-texto"
          />
          <button
            type="submit"
            className="min-h-11 shrink-0 rounded-full bg-cartao-2 px-5 text-sm font-semibold"
          >
            {t("buscar")}
          </button>
        </form>

        <h2 className="font-display text-lg font-bold">
          {t("contas", { total })}
        </h2>

        <ul className="flex flex-col gap-2">
          {pessoas.map((pessoa) => {
            const formas = pessoa.accounts.map((conta) =>
              conta.providerId === "credential" ? t("comSenha") : "Discord",
            );

            return (
              <li
                key={pessoa.id}
                className="flex flex-col gap-3 rounded-2xl bg-cartao-2 p-4"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    image={pessoa.image}
                    nome={pessoa.name}
                    borda={pessoa.bordaDoAvatar}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <span className="truncate">{pessoa.name}</span>
                      <SeloDeCargo papel={pessoa.papel} />
                      {pessoa.blockedAt && (
                        <span className="rounded-full bg-primaria px-2 text-xs font-bold text-sobre-primaria">
                          {t("bloqueada")}
                        </span>
                      )}
                    </p>
                    {pessoa.username && (
                      <Link
                        href={`/u/${pessoa.username}`}
                        className="block truncate text-sm text-texto-suave hover:underline"
                      >
                        @{pessoa.displayUsername ?? pessoa.username}
                      </Link>
                    )}
                  </div>
                </div>

                <div className="text-xs text-texto-suave">
                  <p className="break-all">{pessoa.email}</p>
                  <p>
                    {t("entraCom", { formas: formas.join(", ") || "-" })}
                  </p>
                  <p>
                    {t("criadaEm", { data: data(pessoa.createdAt) })}
                    {pessoa.lastSeenAt &&
                      ` · ${t("vistaEm", { data: data(pessoa.lastSeenAt) })}`}
                  </p>
                </div>

                {pessoa.id === sessao?.user.id ? (
                  <p className="text-sm text-texto-suave">{t("voce")}</p>
                ) : pessoa.papel === "ADMIN" ? (
                  <p className="text-sm text-texto-suave">{t("outroAdmin")}</p>
                ) : (
                  <AcoesDoUsuario
                    key={pessoa.email}
                    pessoaId={pessoa.id}
                    nome={arroba(pessoa)}
                    email={pessoa.email}
                    bloqueada={pessoa.blockedAt !== null}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:p-6">
        <h2 className="font-display text-lg font-bold">{t("registro")}</h2>
        {registros.length === 0 ? (
          <p className="text-sm text-texto-suave">{t("semRegistro")}</p>
        ) : (
          <ul className="divide-y divide-borda">
            {registros.map((item) => (
              <li key={item.id} className="py-2 text-sm">
                <p>
                  {t(`acao.${item.action}`, {
                    admin: item.adminName,
                    alvo: item.targetName,
                  })}
                </p>
                <p className="text-xs break-all text-texto-suave">
                  {data(item.createdAt)}
                  {item.detail && ` · ${item.detail}`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
