import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarPostagens } from "@/lib/buscar-postagens";
import { obterSessao } from "@/lib/sessao";
import { Avatar } from "./Avatar";
import { IconePixel } from "./IconePixel";
import { RolagemHorizontal } from "./RolagemHorizontal";

// "Posts de quem você segue" (canvas Aurora): uma fileira de cartões compactos que
// rola para o lado, com as últimas publicações da Comunidade de quem você segue.
export async function PostsDeQuemSegue() {
  const t = await getTranslations("Inicio");
  const format = await getFormatter();
  const sessao = await obterSessao();
  const meuId = sessao?.user.id ?? null;

  const postagens = meuId
    ? await buscarPostagens(
        meuId,
        {
          AND: [
            {
              author: {
                followers: { some: { followerId: meuId, status: "ACCEPTED" } },
              },
            },
          ],
        },
        10,
      )
    : [];
  // Depois da sessão (dado dinâmico), para o Cache Components aceitar o "agora"
  const agora = new Date();

  return (
    <section aria-labelledby="posts-titulo" className="flex min-w-0 flex-col gap-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="posts-titulo" className="font-display text-[22px]">
          {t("postsQuemSegue")}
        </h2>
        <Link
          href="/comunidade"
          className="shrink-0 text-[13px] font-semibold text-primaria-clara hover:underline"
        >
          {t("abrirComunidade")}
        </Link>
      </div>

      {postagens.length === 0 ? (
        <p className="text-sm text-texto-suave">{t("postsVazio")}</p>
      ) : (
        <RolagemHorizontal className="-mr-4 flex snap-x gap-3.5 overflow-x-auto pr-4 pb-2 [scrollbar-width:none]">
          {postagens.map((post) => {
            const respostas = post.replies.length;
            return (
              <li key={post.id} className="w-[292px] shrink-0 snap-start">
                <Link
                  href={post.game ? `/comunidade?jogo=${post.game.slug}` : "/comunidade"}
                  className="vidro flex h-full flex-col rounded-[20px] border border-luz p-4 hover:bg-cartao-2"
                >
                  <span className="flex items-center gap-2.5">
                    <Avatar
                      image={post.author.image}
                      nome={post.author.name}
                      borda={post.author.bordaDoAvatar}
                      tamanho="pequeno"
                    />
                    <span className="flex min-w-0 flex-col">
                      <strong className="truncate text-[13px]">{post.author.name}</strong>
                      <span className="truncate text-[11px] text-texto-suave">
                        {format.relativeTime(post.createdAt, agora)}
                        {post.game && ` · ${post.game.title}`}
                      </span>
                    </span>
                  </span>

                  <p className="mt-2.5 line-clamp-3 text-[13px] leading-normal text-texto">
                    {post.title ? `${post.title}. ` : ""}
                    {post.text}
                  </p>

                  <span className="mt-auto flex gap-3.5 pt-3 text-xs text-texto-suave">
                    <span
                      className="flex items-center gap-1.5"
                      aria-label={t("curtidas", { count: post._count.votes })}
                    >
                      <IconePixel nome="coracao" tamanho={14} />
                      {post._count.votes}
                    </span>
                    <span
                      className="flex items-center gap-1.5"
                      aria-label={t("comentarios", { count: respostas })}
                    >
                      <IconePixel nome="comunidade" tamanho={14} />
                      {respostas}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </RolagemHorizontal>
      )}
    </section>
  );
}
