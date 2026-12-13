import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/Avatar";
import { BadgesDoCartao } from "@/components/BadgesDoCartao";
import { BotaoSeguir, type EstadoDoSeguir } from "@/components/BotaoSeguir";
import { DestaquesDoPerfil } from "@/components/DestaquesDoPerfil";
import { MarcarSecaoPerfil } from "@/components/MarcarSecaoPerfil";
import { NumerosDaBiblioteca } from "@/components/NumerosDaBiblioteca";
import { SeloDeAmizade } from "@/components/SeloDeAmizade";
import { SeloDeCargo } from "@/components/SeloDeCargo";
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
      papel: true,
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

  // O que a moderação ocultou não conta
  const publicacoes = await prisma.post.count({
    where: { authorId: pessoa.id, hiddenAt: null },
  });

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
    <section className="flex min-w-0 flex-col gap-4 rounded-cartao bg-cartao/80 p-4 backdrop-blur-md md:p-6 lg:p-5">
      {souEu && <MarcarSecaoPerfil />}

      {/* Só este bloco é centralizado: a janela dos destaques continua à esquerda */}
      <div className="flex flex-col items-center gap-3 text-center">
        <Avatar
          image={pessoa.image}
          nome={pessoa.name}
          borda={pessoa.bordaDoAvatar}
          tamanho="grande"
        />

        <div className="flex w-full min-w-0 flex-col items-center gap-1">
          <h1 className="max-w-full font-display text-2xl font-bold break-words">
            {pessoa.name}
          </h1>
          <p className="max-w-full text-sm break-words text-texto-suave">
            @{arroba}
          </p>
          <SeloDeCargo papel={pessoa.papel} comTexto />
          <p className="text-xs text-texto-suave">
            {t("membroDesde", {
              data: format.dateTime(pessoa.createdAt, {
                month: "long",
                year: "numeric",
              }),
            })}
          </p>
          <p className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm">
            <span>
              <strong>{publicacoes}</strong>{" "}
              {t("publicacoesContador", { total: publicacoes })}
            </span>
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
        </div>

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

        <div className="flex flex-wrap items-center justify-center gap-3">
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
      </div>

      {/* Biblioteca privada: só a própria pessoa vê os números */}
      {podeVer && (pessoa.libraryPublic || souEu) && (
        <div className="border-t border-borda pt-4">
          <Suspense fallback={null}>
            <NumerosDaBiblioteca pessoaId={pessoa.id} />
          </Suspense>
        </div>
      )}

      {podeVer && (
        <Suspense fallback={null}>
          <BadgesDoCartao
            pessoaId={pessoa.id}
            usuario={usuario.toLowerCase()}
            veBiblioteca={pessoa.libraryPublic || souEu}
            souEu={souEu}
          />
        </Suspense>
      )}

      {/* Destaques fixados pela pessoa */}
      {podeVer && (
        <Suspense fallback={null}>
          <DestaquesDoPerfil pessoaId={pessoa.id} souEu={souEu} />
        </Suspense>
      )}
    </section>
  );
}
