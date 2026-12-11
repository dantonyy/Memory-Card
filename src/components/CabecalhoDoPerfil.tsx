import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { BotaoSeguir, type EstadoDoSeguir } from "@/components/BotaoSeguir";
import { ConexoesDoPerfil } from "@/components/ConexoesDoPerfil";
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

  return (
    <section className="flex flex-col gap-5 rounded-cartao bg-cartao p-5 shadow-suave md:flex-row md:items-start md:gap-6 md:p-6">
      {souEu && <MarcarSecaoPerfil />}

      <div className="flex flex-1 flex-col gap-5">
        {/* Linha de cima: foto + nome, @, seguidores e botão */}
        <div className="flex flex-col items-center gap-4 text-center md:flex-row md:items-start md:gap-6 md:text-left">
          <Avatar
            image={pessoa.image}
            nome={pessoa.name}
            borda={pessoa.bordaDoAvatar}
            tamanho="grande"
          />

          <div className="flex flex-col gap-1 md:pt-2">
            <h1 className="font-display text-3xl font-bold">{pessoa.name}</h1>
            <p className="text-texto-suave">
              @{arroba} ·{" "}
              {t("membroDesde", {
                data: format.dateTime(pessoa.createdAt, {
                  month: "long",
                  year: "numeric",
                }),
              })}
            </p>

            <p className="mt-1 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm md:justify-start">
              {podeVer ? (
                <Link
                  href={`${caminhoDoPerfil}/seguidores`}
                  className="hover:underline"
                >
                  <strong>{pessoa._count.followers}</strong>{" "}
                  {t("seguidores", { total: pessoa._count.followers })}
                </Link>
              ) : (
                <span>
                  <strong>{pessoa._count.followers}</strong>{" "}
                  {t("seguidores", { total: pessoa._count.followers })}
                </span>
              )}
              {podeVer ? (
                <Link
                  href={`${caminhoDoPerfil}/seguindo`}
                  className="hover:underline"
                >
                  <strong>{pessoa._count.following}</strong> {t("seguindo")}
                </Link>
              ) : (
                <span>
                  <strong>{pessoa._count.following}</strong> {t("seguindo")}
                </span>
              )}
            </p>

            {souEu && (
              <div className="mt-3 flex justify-center md:justify-start">
                <Link
                  href="/configuracoes"
                  className="flex min-h-11 items-center gap-2 rounded-full border border-[#A78BFA] px-5 font-semibold text-[#C4B5FD]"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
                  </svg>
                  {t("editarPerfil")}
                </Link>
              </div>
            )}

            {!souEu && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                {sessao ? (
                  <>
                    <BotaoSeguir
                      alvoId={pessoa.id}
                      estado={estadoDoSeguir}
                      alvoPrivado={!pessoa.profilePublic}
                    />
                    {eleMeSegue && (
                      <SeloDeAmizade
                        tipo={
                          estadoDoSeguir === "SEGUINDO" ? "amigos" : "segueVoce"
                        }
                      />
                    )}
                  </>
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

        {/* Sobre mim: abaixo do bloco foto + nome */}
        {pessoa.bio ? (
          <p className="max-w-xl break-words text-center text-[15px] leading-relaxed md:text-left">
            {pessoa.bio}
          </p>
        ) : (
          souEu && (
            <Link
              href="/configuracoes"
              className="block text-center text-sm text-texto-suave hover:text-texto hover:underline md:text-left"
            >
              {t("escrevaSobreMim")}
            </Link>
          )
        )}

        {/* Números da biblioteca + destaques fixados (quadradinhos) */}
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap">
          {/* Biblioteca privada: só a própria pessoa vê os números */}
          {podeVer && (pessoa.libraryPublic || souEu) && (
            <Suspense
              fallback={
                <div
                  aria-hidden="true"
                  className="grid grid-cols-3 gap-3 md:flex md:flex-wrap"
                >
                  <div className="h-[72px] animate-pulse rounded-2xl bg-cartao-2 md:w-[110px]" />
                  <div className="h-[72px] animate-pulse rounded-2xl bg-cartao-2 md:w-[110px]" />
                  <div className="h-[72px] animate-pulse rounded-2xl bg-cartao-2 md:w-[110px]" />
                </div>
              }
            >
              <NumerosDaBiblioteca pessoaId={pessoa.id} />
            </Suspense>
          )}
          {podeVer && (
            <Suspense fallback={null}>
              <DestaquesDoPerfil pessoaId={pessoa.id} souEu={souEu} />
            </Suspense>
          )}
        </div>
      </div>

      {podeVer && (
        <Suspense fallback={null}>
          <ConexoesDoPerfil pessoaId={pessoa.id} souEu={souEu} />
        </Suspense>
      )}
    </section>
  );
}
