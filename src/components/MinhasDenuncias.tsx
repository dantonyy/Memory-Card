import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { arroba } from "@/lib/arroba";

// Só o que é meu: as denúncias que fiz e as decisões sobre o que escrevi
export async function MinhasDenuncias() {
  const [t, tComunidade, format, sessao] = await Promise.all([
    getTranslations("Denuncias"),
    getTranslations("Comunidade"),
    getFormatter(),
    obterSessao(),
  ]);
  if (!sessao) {
    return (
      <Link href="/entrar" className="font-semibold underline">
        {t("entrar")}
      </Link>
    );
  }
  const userId = sessao.user.id;

  const [minhas, sobreMim] = await Promise.all([
    prisma.report.findMany({
      where: { reporterId: userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        excerpt: true,
        reason: true,
        outcome: true,
        createdAt: true,
        reporterMessage: true,
        onReply: true,
        targetUserId: true,
        postId: true,
        post: {
          select: {
            text: true,
            hiddenAt: true,
            author: { select: { id: true } },
          },
        },
        reply: {
          select: {
            text: true,
            hiddenAt: true,
            author: { select: { id: true } },
          },
        },
      },
    }),
    prisma.moderationNotice.findMany({
      where: {
        userId,
        type: { in: ["CONTENT_HIDDEN", "CONTENT_RESTORED"] },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  // Quem escreveu o que eu denunciei (denúncias antigas só têm o conteúdo)
  const autorDe = (item: (typeof minhas)[number]) =>
    item.targetUserId ??
    (item.onReply || item.reply
      ? item.reply?.author.id
      : item.post?.author.id) ??
    null;
  const pessoas = await prisma.user.findMany({
    where: {
      id: {
        in: minhas.flatMap((item) => {
          const id = autorDe(item);
          return id ? [id] : [];
        }),
      },
    },
    select: { id: true, name: true, username: true },
  });

  const data = (valor: Date) =>
    format.dateTime(valor, {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "America/Sao_Paulo",
    });
  const mensagem = (texto: string) => (
    <p className="rounded-xl bg-cartao px-3 py-2 text-sm break-words whitespace-pre-line">
      <strong>{t("moderacaoDisse")}</strong> {texto}
    </p>
  );

  return (
    <>
      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:p-6">
        <h2 className="font-display text-lg font-bold">{t("minhas")}</h2>
        {minhas.length === 0 && (
          <p className="text-sm text-texto-suave">{t("semMinhas")}</p>
        )}
        {minhas.map((item) => {
          const emResposta = item.onReply || item.reply !== null;
          const conteudo = emResposta ? item.reply : item.post;
          const autor = pessoas.find((pessoa) => pessoa.id === autorDe(item));
          // O link só aparece se o conteúdo ainda estiver no ar
          const noAr =
            item.postId !== null &&
            item.post?.hiddenAt === null &&
            conteudo !== null &&
            conteudo.hiddenAt === null;

          return (
            <article
              key={item.id}
              className="flex flex-col gap-2 rounded-2xl bg-cartao-2 p-4"
            >
              <p className="self-start rounded-full bg-cartao px-3 py-1 text-xs font-bold text-primaria-clara">
                {t(`situacao.${item.outcome ?? "PENDENTE"}`)}
              </p>
              <p className="text-sm font-semibold">
                {t(emResposta ? "respostaDe" : "publicacaoDe")}{" "}
                {autor?.username ? (
                  <Link href={`/u/${autor.username}`} className="underline">
                    {arroba(autor)}
                  </Link>
                ) : (
                  (autor ? arroba(autor) : t("contaRemovida"))
                )}
              </p>
              <blockquote className="border-l-2 border-borda pl-3 text-sm break-words whitespace-pre-line">
                {item.excerpt ?? conteudo?.text ?? ""}
              </blockquote>
              <p className="text-xs text-texto-suave">
                {data(item.createdAt)} · {tComunidade(`motivo.${item.reason}`)}
              </p>
              {noAr && (
                <Link
                  href={`/comunidade/${item.postId}`}
                  className="self-start text-sm font-semibold text-primaria-clara underline"
                >
                  {t("verPublicacao")}
                </Link>
              )}
              {item.reporterMessage && mensagem(item.reporterMessage)}
            </article>
          );
        })}
      </section>

      {sobreMim.length > 0 && (
        <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:p-6">
          <h2 className="font-display text-lg font-bold">{t("sobreMim")}</h2>
          {sobreMim.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-2 rounded-2xl bg-cartao-2 p-4"
            >
              <p className="self-start rounded-full bg-cartao px-3 py-1 text-xs font-bold text-primaria-clara">
                {t(`aviso.${item.type}`)}
              </p>
              <p className="text-sm break-words">{item.excerpt}</p>
              <p className="text-xs text-texto-suave">
                {data(item.createdAt)}
                {item.reason && ` · ${tComunidade(`motivo.${item.reason}`)}`}
              </p>
              {item.message && mensagem(item.message)}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
