import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarMeuPapel } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { BotoesDeModeracao } from "./BotoesDeModeracao";
import { arroba } from "@/lib/arroba";

const AUTOR = {
  select: { id: true, name: true, username: true },
} as const;

export async function PainelDeModeracao() {
  // Para quem não modera, a página "não existe"
  const papel = await buscarMeuPapel();
  if (papel === "USUARIO") notFound();
  const sessao = await obterSessao();
  const meuId = sessao?.user.id ?? "";
  // Moderador não vê (nem decide) denúncia contra si mesmo
  const esconderDeMim = papel !== "ADMIN";

  const [t, tComunidade, format, denuncias, posts, respostas, pessoas] =
    await Promise.all([
      getTranslations("Moderacao"),
      getTranslations("Comunidade"),
      getFormatter(),
      prisma.report.findMany({
        where: {
          resolvedAt: null,
          postId: { not: null },
          ...(esconderDeMim
            ? { OR: [{ targetUserId: null }, { targetUserId: { not: meuId } }] }
            : {}),
        },
        orderBy: { createdAt: "asc" },
        take: 200,
        select: {
          postId: true,
          replyId: true,
          reason: true,
          createdAt: true,
          post: { select: { text: true, author: AUTOR } },
          reply: { select: { text: true, author: AUTOR } },
        },
      }),
      prisma.post.findMany({
        where: { hiddenAt: { not: null } },
        orderBy: { hiddenAt: "desc" },
        take: 20,
        select: { id: true, text: true, author: AUTOR },
      }),
      prisma.postReply.findMany({
        where: { hiddenAt: { not: null } },
        orderBy: { hiddenAt: "desc" },
        take: 20,
        select: { id: true, postId: true, text: true, author: AUTOR },
      }),
      // Quem já recebeu ou fez alguma denúncia
      prisma.user.findMany({
        where: {
          OR: [
            { reports: { some: {} } },
            {
              id: {
                in: (
                  await prisma.report.findMany({
                    where: { targetUserId: { not: null } },
                    distinct: ["targetUserId"],
                    select: { targetUserId: true },
                    take: 100,
                  })
                ).flatMap((d) => (d.targetUserId ? [d.targetUserId] : [])),
              },
            },
          ],
        },
        orderBy: { name: "asc" },
        take: 50,
        select: { id: true, name: true, username: true },
      }),
    ]);
  const agora = new Date();

  // Várias denúncias do mesmo conteúdo viram um cartão só
  const alvos = new Map<string, typeof denuncias>();
  for (const denuncia of denuncias) {
    const chave = `${denuncia.postId}-${denuncia.replyId ?? 0}`;
    alvos.set(chave, [...(alvos.get(chave) ?? []), denuncia]);
  }

  const ocultos = [
    ...posts.map((p) => ({ ...p, postId: p.id, replyId: null })),
    ...respostas.map((r) => ({ ...r, replyId: r.id })),
  ];

  const nomeComHistorico = (autor: {
    id: string;
    name: string;
    username: string | null;
  }) => (
    <Link
      href={`/moderacao/${autor.id}`}
      className="font-bold text-primaria-clara hover:underline"
    >
      {arroba(autor)}
    </Link>
  );

  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl">
          {t("pendentes", { total: alvos.size })}
        </h2>
        {alvos.size === 0 && (
          <p className="vidro rounded-[20px] border border-luz p-4 text-sm text-texto-suave">
            {t("semPendentes")}
          </p>
        )}
        {[...alvos].map(([chave, lista]) => {
          const { postId, replyId, post, reply, createdAt } = lista[0];
          const alvo = reply ?? post;
          if (!alvo || postId === null) return null;
          const motivos = [...new Set(lista.map((d) => d.reason))]
            .map((motivo) => tComunidade(`motivo.${motivo}`))
            .join(", ");

          return (
            <article
              key={chave}
              className="flex flex-col gap-3 vidro rounded-[20px] border border-luz p-4 md:p-5"
            >
              <p className="text-xs text-texto-suave">
                {t(replyId === null ? "publicacaoDe" : "respostaDe")}{" "}
                {nomeComHistorico(alvo.author)}
                {" · "}
                {format.relativeTime(createdAt, agora)}
              </p>
              <p className="text-[15px] break-words whitespace-pre-line">
                {alvo.text}
              </p>
              <p className="self-start rounded-full border border-primaria-clara/30 bg-primaria/20 px-3 py-1 text-xs font-bold text-primaria-clara">
                {t("denuncias", { total: lista.length, motivos })}
              </p>
              <Link
                href={`/comunidade/${postId}`}
                className="self-start text-sm font-semibold text-primaria-clara hover:underline"
              >
                {t("verContexto")}
              </Link>
              <BotoesDeModeracao postId={postId} replyId={replyId} />
            </article>
          );
        })}
      </section>

      {ocultos.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl">{t("ocultados")}</h2>
          {ocultos.map((item) => (
            <article
              key={`${item.postId}-${item.replyId ?? 0}`}
              className="flex flex-col gap-3 vidro rounded-[20px] border border-luz p-4 md:p-5"
            >
              <p className="text-xs text-texto-suave">
                {t(item.replyId === null ? "publicacaoDe" : "respostaDe")}{" "}
                {nomeComHistorico(item.author)}
              </p>
              <p className="text-sm break-words whitespace-pre-line text-texto-suave">
                {item.text}
              </p>
              <BotoesDeModeracao
                postId={item.postId}
                replyId={item.replyId}
                oculto
              />
            </article>
          ))}
        </section>
      )}

      {pessoas.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl">{t("historico")}</h2>
          <ul className="flex flex-wrap gap-2">
            {pessoas.map((pessoa) => (
              <li key={pessoa.id}>
                <Link
                  href={`/moderacao/${pessoa.id}`}
                  className="vidro flex min-h-10 items-center rounded-full border border-luz px-4 text-sm font-semibold hover:bg-white/[.07]"
                >
                  {arroba(pessoa)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
