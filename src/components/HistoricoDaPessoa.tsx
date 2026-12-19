import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarMeuPapel } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { arroba } from "@/lib/arroba";

export async function HistoricoDaPessoa({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const papel = await buscarMeuPapel();
  if (papel === "USUARIO") notFound();
  const [{ id }, sessao] = await Promise.all([params, obterSessao()]);
  const meuId = sessao?.user.id ?? "";
  const souAdmin = papel === "ADMIN";
  // Moderador não vê o próprio histórico, nem as denúncias contra si na lista
  // dos outros (isso entregaria quem denunciou)
  if (!souAdmin && id === meuId) notFound();
  const semAsMinhas = souAdmin
    ? {}
    : { OR: [{ targetUserId: null }, { targetUserId: { not: meuId } }] };

  const pessoa = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, username: true },
  });
  if (!pessoa) notFound();

  const [t, tComunidade, format, recebidas, feitas, ocultacoes, acoes] =
    await Promise.all([
      getTranslations("Moderacao"),
      getTranslations("Comunidade"),
      getFormatter(),
      prisma.report.findMany({
        where: { targetUserId: id },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.report.findMany({
        where: { reporterId: id, ...semAsMinhas },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.moderationNotice.findMany({
        where: {
          userId: id,
          type: { in: ["CONTENT_HIDDEN", "CONTENT_RESTORED"] },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      souAdmin
        ? prisma.adminLog.findMany({
            where: { targetId: id },
            orderBy: { createdAt: "desc" },
            take: 30,
          })
        : [],
    ]);

  const data = (valor: Date) =>
    format.dateTime(valor, {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "America/Sao_Paulo",
    });

  const denuncias = (titulo: string, lista: typeof recebidas) => (
    <section className="flex flex-col gap-2 vidro rounded-[20px] border border-luz p-4 md:p-5">
      <h2 className="font-display text-xl">
        {titulo} ({lista.length})
      </h2>
      {lista.length === 0 && (
        <p className="text-sm text-texto-suave">{t("nada")}</p>
      )}
      <ul className="divide-y divide-white/10">
        {lista.map((item) => (
          <li key={item.id} className="py-2 text-sm">
            <p className="break-words">{item.excerpt}</p>
            <p className="text-xs text-texto-suave">
              {data(item.createdAt)} · {tComunidade(`motivo.${item.reason}`)} ·{" "}
              {t(`situacao.${item.outcome ?? "PENDENTE"}`)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <>
      <p className="font-display text-xl">
        {pessoa.username ? (
          <Link href={`/u/${pessoa.username}`} className="text-primaria-clara hover:underline">
            {arroba(pessoa)}
          </Link>
        ) : (
          pessoa.name
        )}
      </p>

      {denuncias(t("recebidas"), recebidas)}

      <section className="flex flex-col gap-2 vidro rounded-[20px] border border-luz p-4 md:p-5">
        <h2 className="font-display text-xl">
          {t("decisoes")} ({ocultacoes.length})
        </h2>
        {ocultacoes.length === 0 && (
          <p className="text-sm text-texto-suave">{t("nada")}</p>
        )}
        <ul className="divide-y divide-white/10">
          {ocultacoes.map((item) => (
            <li key={item.id} className="py-2 text-sm">
              <p className="break-words">{item.excerpt}</p>
              <p className="text-xs text-texto-suave">
                {data(item.createdAt)} · {t(`aviso.${item.type}`)}
                {item.message && ` · “${item.message}”`}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {denuncias(t("feitas"), feitas)}

      {acoes.length > 0 && (
        <section className="flex flex-col gap-2 vidro rounded-[20px] border border-luz p-4 md:p-5">
          <h2 className="font-display text-xl">{t("acoesNaConta")}</h2>
          <ul className="divide-y divide-white/10">
            {acoes.map((item) => (
              <li key={item.id} className="py-2 text-sm">
                <p>{t(`acao.${item.action}`, { admin: item.adminName })}</p>
                <p className="text-xs break-all text-texto-suave">
                  {data(item.createdAt)}
                  {item.detail && ` · ${item.detail}`}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
