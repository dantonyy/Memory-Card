import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { BotaoSeguir, type EstadoDoSeguir } from "@/components/BotaoSeguir";
import { DestaquesDoPerfil } from "@/components/DestaquesDoPerfil";
import { MarcarSecaoPerfil } from "@/components/MarcarSecaoPerfil";
import { NumerosDaBiblioteca } from "@/components/NumerosDaBiblioteca";
import { SeloDeAmizade } from "@/components/SeloDeAmizade";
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
      bordaDoAvatar: true,
      libraryPublic: true,
      profilePublic: true,
      bio: true,
      createdAt: true,
      // Só conta quem já segue de fato (pedidos pendentes não entram)
      _count: {
        select: {
          followers: { where: { status: "ACCEPTED" } },
          following: { where: { status: "ACCEPTED" } },
        },
      },
    },
  });

  if (!pessoa) notFound();

  const souEu = sessao?.user.id === pessoa.id;
  const minhaLigacao =
    sessao && !souEu
      ? await prisma.follow.findUnique({
          where: {
            followerId_followingId: {
              followerId: sessao.user.id,
              followingId: pessoa.id,
            },
          },
          select: { status: true },
        })
      : null;
  const estadoDoSeguir: EstadoDoSeguir =
    minhaLigacao?.status === "ACCEPTED"
      ? "SEGUINDO"
      : minhaLigacao?.status === "PENDING"
        ? "PENDENTE"
        : "NENHUM";
  // Esta pessoa me segue? (para o selo "Amigos" / "Segue você")
  const eleMeSegue =
    sessao && !souEu
      ? (
          await prisma.follow.findUnique({
            where: {
              followerId_followingId: {
                followerId: pessoa.id,
                followingId: sessao.user.id,
              },
            },
            select: { status: true },
          })
        )?.status === "ACCEPTED"
      : false;
  // Perfil privado: quem ainda não foi aceito vê só este cabeçalho
  const podeVer =
    pessoa.profilePublic || souEu || minhaLigacao?.status === "ACCEPTED";

  const arroba = pessoa.displayUsername ?? pessoa.username;
  const caminhoDoPerfil = `/u/${usuario.toLowerCase()}`;

  const contador = (href: string, total: number, texto: string) =>
    podeVer ? (
      <Link href={href} className="hover:underline">
        <strong>{total}</strong> {texto}
      </Link>
    ) : (
      <span>
        <strong>{total}</strong> {texto}
      </span>
    );

  return (
    <section className="flex flex-col gap-4 rounded-cartao bg-cartao/80 p-4 backdrop-blur-md md:p-6">
      {souEu && <MarcarSecaoPerfil />}

      <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
        <Avatar
          image={pessoa.image}
          nome={pessoa.name}
          borda={pessoa.bordaDoAvatar}
          tamanho="grande"
        />

        <div className="ml-auto flex flex-wrap items-center justify-end gap-3 md:order-4 md:ml-0">
          {souEu && (
            <Link
              href="/configuracoes"
              className="flex min-h-11 items-center rounded-full border border-borda px-5 text-sm font-bold"
            >
              {t("editarPerfil")}
            </Link>
          )}

          {!souEu &&
            (sessao ? (
              <>
                {eleMeSegue && (
                  <SeloDeAmizade
                    tipo={
                      estadoDoSeguir === "SEGUINDO" ? "amigos" : "segueVoce"
                    }
                  />
                )}
                <BotaoSeguir
                  alvoId={pessoa.id}
                  estado={estadoDoSeguir}
                  alvoPrivado={!pessoa.profilePublic}
                />
              </>
            ) : (
              <Link
                href="/entrar"
                className="rounded-full bg-cartao-2 px-5 py-2 font-semibold text-texto"
              >
                {t("entrarParaSeguir")}
              </Link>
            ))}
        </div>

        <div className="flex w-full min-w-0 flex-col gap-1 md:order-2 md:w-auto md:flex-1">
          <h1 className="font-display text-2xl font-bold break-words">
            {pessoa.name}
          </h1>
          <p className="text-sm text-texto-suave">
            @{arroba} ·{" "}
            {t("membroDesde", {
              data: format.dateTime(pessoa.createdAt, {
                month: "long",
                year: "numeric",
              }),
            })}
          </p>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {contador(
              `${caminhoDoPerfil}/seguidores`,
              pessoa._count.followers,
              t("seguidores", { total: pessoa._count.followers }),
            )}
            {contador(
              `${caminhoDoPerfil}/seguindo`,
              pessoa._count.following,
              t("seguindo"),
            )}
          </p>
          {pessoa.bio ? (
            <p className="max-w-xl text-[15px] leading-relaxed break-words">
              {pessoa.bio}
            </p>
          ) : (
            souEu && (
              <Link
                href="/configuracoes"
                className="text-sm text-texto-suave hover:text-texto hover:underline"
              >
                {t("escrevaSobreMim")}
              </Link>
            )
          )}
        </div>

        {/* Números ao lado do nome (no celular, embaixo dele).
            Biblioteca privada: só a própria pessoa vê. */}
        {podeVer && (pessoa.libraryPublic || souEu) && (
          <div className="w-full md:order-3 md:w-auto md:self-center md:pr-4">
            <Suspense fallback={null}>
              <NumerosDaBiblioteca pessoaId={pessoa.id} />
            </Suspense>
          </div>
        )}
      </div>

      {/* Destaques fixados pela pessoa (as conquistas entram nesta linha) */}
      {podeVer && (
        <Suspense fallback={null}>
          <DestaquesDoPerfil pessoaId={pessoa.id} souEu={souEu} />
        </Suspense>
      )}
    </section>
  );
}
