import type { ReactNode } from "react";
import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehModerador } from "@/lib/admin";
import { buscarAtividadeDeQuemSegue } from "@/lib/biblioteca";
import { buscarPostagens } from "@/lib/buscar-postagens";
import { urlCapa } from "@/lib/jogos";
import { obterSessao } from "@/lib/sessao";
import { Avatar } from "./Avatar";
import { ChipNota } from "./ChipNota";
import { DetalhesDaAtividade } from "./DetalhesDaAtividade";
import { FiltroDoFeed } from "./FiltroDoFeed";
import { HistoricoDaAtividade } from "./HistoricoDaAtividade";
import { itensDasPostagens } from "./itensDasPostagens";
import { itensDeNoticias } from "./itensDeNoticias";
import { NomeDaPessoa } from "./NomeDaPessoa";
import { arroba } from "@/lib/arroba";

export async function AtividadeDeAmigos() {
  const t = await getTranslations("Inicio");
  const format = await getFormatter();
  const sessao = await obterSessao();
  const meuId = sessao?.user.id ?? null;
  // Atividades de quem eu sigo, publicações da Comunidade e notícias dos
  // portais que sigo, no mesmo feed
  const [atividades, postagens, moderador] = await Promise.all([
    meuId ? buscarAtividadeDeQuemSegue(meuId, 20) : [],
    buscarPostagens(meuId, {}, 20),
    ehModerador(),
  ]);
  // Depois da sessão (dado dinâmico), para o Cache Components aceitar o "agora"
  const agora = new Date();

  const itens = atividades.map(({ principal: item, anteriores }) => {
    // Tags usadas nas frases das mensagens: <n> nome em negrito (com link
    // para o perfil), <j> link do jogo.
    // A 1ª <n> da frase é quem fez a atividade; a 2ª (só em "seguiu") é
    // quem foi seguido. Sem username não existe página: fica só o texto.
    let nomesDesenhados = 0;
    const negrito = (chunks: ReactNode) => {
      const pessoa = nomesDesenhados === 0 ? item.actor : item.target;
      nomesDesenhados += 1;

      return pessoa ? (
        <NomeDaPessoa
          name={pessoa.name}
          username={pessoa.username}
          papel={pessoa.papel}
        />
      ) : (
        <strong className="font-bold text-texto">{chunks}</strong>
      );
    };
    const linkDoJogo = (chunks: ReactNode) =>
      item.game ? (
        <Link
          href={`/jogos/${item.game.slug}`}
          className="font-bold text-primaria-clara"
        >
          {chunks}
        </Link>
      ) : (
        chunks
      );

    const valores = {
      nome: arroba(item.actor),
      jogo: item.game?.title ?? "",
      alvo: item.target ? arroba(item.target) : "",
      n: negrito,
      j: linkDoJogo,
    };

    let frase: ReactNode;
    if (item.type === "FOLLOWED") {
      frase = t.rich("atividade.seguiu", valores);
    } else if (item.type === "RATED") {
      frase = t.rich("atividade.avaliou", valores);
    } else if (item.status) {
      frase = t.rich(`atividade.status.${item.status}`, valores);
    } else {
      frase = t.rich("atividade.atualizou", valores);
    }

    const capa = item.game?.coverImageId;

    return {
      chave: `atividade-${item.id}`,
      data: item.createdAt,
      amigos: true,
      comunidade: false,
      avaliacao: item.rating != null,
      noticia: false,
      soNaAba: false,
      conteudo: (
        <article className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            <Avatar
              image={item.actor.image}
              nome={item.actor.name}
              borda={item.actor.bordaDoAvatar}
              tamanho="pequeno"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-texto-suave">{frase}</p>
              <p className="text-xs break-words text-texto-suave">
                {item.actor.username && `@${item.actor.username} · `}
                <time
                  dateTime={(item.happenedAt ?? item.createdAt).toISOString()}
                >
                  {item.happenedAt
                    ? format.dateTime(item.happenedAt, {
                        dateStyle: "medium",
                        timeZone: "UTC",
                      })
                    : format.relativeTime(item.createdAt, agora)}
                </time>
              </p>
            </div>
          </div>

          <DetalhesDaAtividade
            comeco={item.feelingPrefix}
            emoji={item.feelingEmoji}
            sentimento={item.feelingText}
            comentario={item.comment}
          />

          {item.game && capa && (
            <div className="flex items-start gap-3">
              <Link href={`/jogos/${item.game.slug}`} className="shrink-0">
                <Image
                  src={urlCapa(capa)}
                  alt={item.game.title}
                  width={72}
                  height={96}
                  className="h-24 w-[72px] rounded-controle object-cover"
                />
              </Link>
              {item.rating != null && (
                <ChipNota nota={item.rating} estrelas />
              )}
            </div>
          )}

          <HistoricoDaAtividade itens={anteriores} agora={agora} />
        </article>
      ),
    };
  });

  const publicacoes = await itensDasPostagens(postagens, { meuId, moderador });
  const datas = new Map(postagens.map((post) => [post.id, post.createdAt]));
  const noticias = await itensDeNoticias(meuId, agora);
  const tudo = [
    ...itens,
    ...noticias,
    ...publicacoes.map((post) => ({
      chave: `post-${post.id}`,
      data: datas.get(post.id) ?? agora,
      amigos: false,
      comunidade: true,
      avaliacao: false,
      noticia: false,
      soNaAba: false,
      conteudo: post.conteudo,
    })),
  ].sort((a, b) => b.data.getTime() - a.data.getTime());

  return (
    <section aria-labelledby="feed-titulo">
      <FiltroDoFeed
        titulo={t("feed")}
        rotulos={{
          tudo: t("feedTudo"),
          amigos: t("feedAmigos"),
          noticias: t("feedNoticias"),
          comunidade: t("feedComunidade"),
          avaliacoes: t("feedAvaliacoes"),
        }}
        textosVazios={{
          tudo: t("feedVazio"),
          amigos: t("feedSemAmigos"),
          noticias: t("feedSemNoticias"),
          comunidade: t("feedSemPublicacoes"),
          avaliacoes: t("feedSemAvaliacoes"),
        }}
        rotuloVerTudo={t("feedVerComunidade")}
        rotuloVerNoticias={t("feedVerNoticias")}
        itens={tudo}
      />
    </section>
  );
}
