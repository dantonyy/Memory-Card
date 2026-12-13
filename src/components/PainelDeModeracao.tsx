import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehModerador } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { BotoesDeModeracao } from "./BotoesDeModeracao";

const AUTOR = { select: { name: true } } as const;

export async function PainelDeModeracao() {
  // Para quem não modera, a página "não existe"
  if (!(await ehModerador())) notFound();

  const [t, tComunidade, format, denuncias, posts, respostas] =
    await Promise.all([
      getTranslations("Moderacao"),
      getTranslations("Comunidade"),
      getFormatter(),
      prisma.report.findMany({
        where: { resolvedAt: null },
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

  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">
          {t("pendentes", { total: alvos.size })}
        </h2>
        {alvos.size === 0 && (
          <p className="rounded-cartao bg-cartao p-4 text-sm text-texto-suave">
            {t("semPendentes")}
          </p>
        )}
        {[...alvos].map(([chave, lista]) => {
          const { postId, replyId, post, reply, createdAt } = lista[0];
          const alvo = reply ?? post;
          const motivos = [...new Set(lista.map((d) => d.reason))]
            .map((motivo) => tComunidade(`motivo.${motivo}`))
            .join(", ");

          return (
            <article
              key={chave}
              className="flex flex-col gap-3 rounded-cartao bg-cartao p-4"
            >
              <p className="text-xs text-texto-suave">
                {t(replyId === null ? "publicacaoDe" : "respostaDe", {
                  nome: alvo.author.name,
                })}
                {" · "}
                {format.relativeTime(createdAt, agora)}
              </p>
              <p className="text-[15px] break-words whitespace-pre-line">
                {alvo.text}
              </p>
              <p className="text-sm font-semibold text-primaria-clara">
                {t("denuncias", { total: lista.length, motivos })}
              </p>
              <Link
                href={`/comunidade/${postId}`}
                className="self-start text-sm font-semibold underline"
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
          <h2 className="font-display text-xl font-bold">{t("ocultados")}</h2>
          {ocultos.map((item) => (
            <article
              key={`${item.postId}-${item.replyId ?? 0}`}
              className="flex flex-col gap-3 rounded-cartao bg-cartao p-4"
            >
              <p className="text-xs text-texto-suave">
                {t(item.replyId === null ? "publicacaoDe" : "respostaDe", {
                  nome: item.author.name,
                })}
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
    </>
  );
}
