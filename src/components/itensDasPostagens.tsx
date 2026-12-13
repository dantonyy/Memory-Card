import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { buscarPostagens } from "@/lib/buscar-postagens";
import { urlCapa } from "@/lib/jogos";
import { extrairMencoes } from "@/lib/postagens";
import { prisma } from "@/lib/prisma";
import { ApagarPostagem } from "./ApagarPostagem";
import { Avatar } from "./Avatar";
import { Denunciar } from "./Denunciar";
import { InteracoesDaPostagem } from "./InteracoesDaPostagem";
import { SeloDeCargo } from "./SeloDeCargo";
import { TextoComMencoes } from "./TextoComMencoes";

// Desenha os cartões das postagens. Chame só depois de ler o banco (usa o "agora").
export async function itensDasPostagens(
  postagens: Awaited<ReturnType<typeof buscarPostagens>>,
  {
    meuId,
    moderador,
    mostrarJogo = true,
    abertas = false,
  }: {
    meuId: string | null;
    moderador: boolean;
    mostrarJogo?: boolean;
    // Na página de uma publicação as respostas já vêm abertas
    abertas?: boolean;
  },
) {
  const [t, format] = await Promise.all([
    getTranslations("Comunidade"),
    getFormatter(),
  ]);
  const agora = new Date();

  // Quais "@nomes" dos textos são pessoas de verdade (uma consulta só)
  const citados = postagens.flatMap((post) => [
    ...extrairMencoes(post.text),
    ...post.replies.flatMap((resposta) => extrairMencoes(resposta.text)),
  ]);
  const pessoas =
    citados.length > 0
      ? await prisma.user.findMany({
          where: { username: { in: citados } },
          select: { username: true },
        })
      : [];
  const existentes = new Set(pessoas.map((pessoa) => pessoa.username ?? ""));

  return postagens.map((post) => {
    const { author, game } = post;

    return {
      id: post.id,
      tag: post.tag,
      // "Populares": votos e respostas, pesando menos conforme envelhece
      pontos:
        (post._count.votes + post.replies.length) /
        ((agora.getTime() - post.createdAt.getTime()) / 3_600_000 + 2) ** 1.5,
      conteudo: (
        <article className="flex flex-col gap-2.5 p-1">
          <div className="flex items-center gap-2.5">
            <Avatar
              image={author.image}
              nome={author.name}
              borda={author.bordaDoAvatar}
              tamanho="pequeno"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-sm font-bold">
                {author.username ? (
                  <Link
                    href={`/u/${author.username}`}
                    className="truncate hover:underline"
                  >
                    {author.name}
                  </Link>
                ) : (
                  <span className="truncate">{author.name}</span>
                )}
                {author.papel !== "USUARIO" && (
                  <SeloDeCargo papel={author.papel} />
                )}
              </p>
              <time
                dateTime={post.createdAt.toISOString()}
                className="text-xs text-texto-suave"
              >
                {format.relativeTime(post.createdAt, agora)}
              </time>
            </div>
            <div className="flex self-start">
              {meuId !== null && post.authorId !== meuId && (
                <Denunciar postId={post.id} />
              )}
              {(post.authorId === meuId || moderador) && (
                <ApagarPostagem id={post.id} />
              )}
            </div>
          </div>

          {((mostrarJogo && game) || post.tag) && (
            <div className="flex flex-wrap items-center gap-2">
              {mostrarJogo && game && (
                <Link
                  href={`/jogos/${game.slug}`}
                  className="flex items-center gap-2 rounded-xl bg-cartao-2 py-1 pr-3 pl-1 text-xs font-semibold"
                >
                  {game.coverImageId && (
                    <Image
                      src={urlCapa(game.coverImageId, "t_cover_small")}
                      alt=""
                      width={24}
                      height={32}
                      className="h-8 w-6 rounded-md object-cover"
                    />
                  )}
                  {game.title}
                </Link>
              )}
              {post.tag && (
                <span className="rounded-xl bg-cartao-2 px-3 py-2 text-xs font-bold text-primaria-clara">
                  {t(`tag.${post.tag}`)}
                </span>
              )}
            </div>
          )}

          <p className="text-[15px] leading-relaxed break-words whitespace-pre-line">
            <TextoComMencoes texto={post.text} existentes={existentes} />
          </p>

          <InteracoesDaPostagem
            postId={post.id}
            votos={post._count.votes}
            votei={post.votes.length > 0}
            logado={meuId !== null}
            marcarAutor={post.authorId === meuId ? null : author.username}
            abertaNoInicio={abertas}
            podeCompartilhar={author.profilePublic}
            respostas={post.replies.map((resposta) => ({
              id: resposta.id,
              parentId: resposta.parentId,
              nome: resposta.author.name,
              marcar: resposta.author.username,
              podeApagar: resposta.authorId === meuId || moderador,
              podeDenunciar: meuId !== null && resposta.authorId !== meuId,
              avatar: (
                <Avatar
                  image={resposta.author.image}
                  nome={resposta.author.name}
                  borda={resposta.author.bordaDoAvatar}
                  tamanho="pequeno"
                />
              ),
              conteudo: (
                <>
                    <p className="text-xs text-texto-suave">
                      <strong className="text-sm text-texto">
                        {resposta.author.username ? (
                          <Link
                            href={`/u/${resposta.author.username}`}
                            className="hover:underline"
                          >
                            {resposta.author.name}
                          </Link>
                        ) : (
                          resposta.author.name
                        )}
                      </strong>{" "}
                      · {format.relativeTime(resposta.createdAt, agora)}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed break-words whitespace-pre-line">
                      <TextoComMencoes
                        texto={resposta.text}
                        existentes={existentes}
                      />
                    </p>
                </>
              ),
            }))}
          />

        </article>
      ),
    };
  });
}
