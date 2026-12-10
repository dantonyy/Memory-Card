import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { BotaoSeguir } from "@/components/BotaoSeguir";
import { ConexoesDoPerfil } from "@/components/ConexoesDoPerfil";
import { MarcarSecaoPerfil } from "@/components/MarcarSecaoPerfil";
import { Link } from "@/i18n/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function CabecalhoDoPerfil({
  params,
}: {
  params: Promise<{ usuario: string }>;
}) {
  const { usuario } = await params;
  const [t, format, sessao] = await Promise.all([
    getTranslations("PerfilPublico"),
    getFormatter(),
    auth.api.getSession({ headers: await headers() }),
  ]);

  // O plugin de username do Better Auth guarda o username em minúsculo.
  const pessoa = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: {
      id: true,
      name: true,
      username: true,
      displayUsername: true,
      image: true,
      bio: true,
      createdAt: true,
      _count: { select: { followers: true, following: true } },
    },
  });

  if (!pessoa) notFound();

  const souEu = sessao?.user.id === pessoa.id;
  const jaSigo =
    sessao && !souEu
      ? (await prisma.follow.findUnique({
          where: {
            followerId_followingId: {
              followerId: sessao.user.id,
              followingId: pessoa.id,
            },
          },
          select: { followerId: true },
        })) !== null
      : false;

  const arroba = pessoa.displayUsername ?? pessoa.username;
  const inicial = pessoa.name.trim().charAt(0).toUpperCase();
  const caminhoDoPerfil = `/u/${usuario.toLowerCase()}`;

  return (
    <section className="flex flex-col gap-5 rounded-cartao bg-cartao p-5 shadow-suave md:flex-row md:items-start md:gap-6 md:p-6">
      {souEu && <MarcarSecaoPerfil />}

      <div className="flex flex-1 flex-col items-center gap-4 text-center md:flex-row md:items-start md:gap-6 md:text-left">
        {pessoa.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pessoa.image}
            alt=""
            className="h-24 w-24 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-primaria font-display text-4xl font-bold text-sobre-primaria"
          >
            {inicial}
          </div>
        )}

        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-bold">{pessoa.name}</h1>
          <p className="text-texto-suave">@{arroba}</p>

          {pessoa.bio ? (
            <p className="mt-1 max-w-md break-words text-sm leading-relaxed">
              {pessoa.bio}
            </p>
          ) : (
            souEu && (
              <Link
                href="/configuracoes"
                className="mt-1 text-sm text-texto-suave hover:text-texto hover:underline"
              >
                {t("escrevaSobreMim")}
              </Link>
            )
          )}

          <p className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm md:justify-start">
            <Link
              href={`${caminhoDoPerfil}/seguidores`}
              className="hover:underline"
            >
              <strong>{pessoa._count.followers}</strong>{" "}
              {t("seguidores", { total: pessoa._count.followers })}
            </Link>
            <Link
              href={`${caminhoDoPerfil}/seguindo`}
              className="hover:underline"
            >
              <strong>{pessoa._count.following}</strong> {t("seguindo")}
            </Link>
          </p>
          <p className="text-sm text-texto-suave">
            {t("membroDesde", {
              data: format.dateTime(pessoa.createdAt, {
                month: "long",
                year: "numeric",
              }),
            })}
          </p>

          {souEu && (
            <div className="mt-3 flex justify-center md:justify-start">
              <Link
                href="/configuracoes"
                className="rounded-full bg-cartao-2 px-5 py-2 font-semibold text-texto"
              >
                {t("editarPerfil")}
              </Link>
            </div>
          )}

          {!souEu && (
            <div className="mt-3 flex justify-center md:justify-start">
              {sessao ? (
                <BotaoSeguir alvoId={pessoa.id} seguindo={jaSigo} />
              ) : (
                <Link
                  href="/entrar"
                  className="rounded-full bg-cartao-2 px-5 py-2 font-semibold text-texto"
                >
                  {t("entrarParaSeguir")}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      <Suspense fallback={null}>
        <ConexoesDoPerfil pessoaId={pessoa.id} souEu={souEu} />
      </Suspense>
    </section>
  );
}
