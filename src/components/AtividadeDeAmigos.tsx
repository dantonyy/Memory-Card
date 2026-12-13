import type { ReactNode } from "react";
import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarAtividadeDeQuemSegue } from "@/lib/biblioteca";
import { urlCapa } from "@/lib/jogos";
import { obterSessao } from "@/lib/sessao";
import { Avatar } from "./Avatar";
import { ChipNota } from "./ChipNota";
import { DetalhesDaAtividade } from "./DetalhesDaAtividade";
import { FiltroDoFeed } from "./FiltroDoFeed";
import { HistoricoDaAtividade } from "./HistoricoDaAtividade";
import { SeloDeCargo } from "./SeloDeCargo";

export async function AtividadeDeAmigos() {
  const t = await getTranslations("Inicio");
  const format = await getFormatter();
  const sessao = await obterSessao();
  const atividades = sessao
    ? await buscarAtividadeDeQuemSegue(sessao.user.id, 20)
    : [];
  // Depois da sessão (dado dinâmico), para o Cache Components aceitar o "agora"
  const agora = new Date();

  const itens = atividades.map(({ principal: item, anteriores }) => {
    const primeiroNome = item.actor.name.split(" ")[0];

    // Tags usadas nas frases das mensagens: <n> nome em negrito (com link
    // para o perfil), <j> link do jogo.
    // A 1ª <n> da frase é quem fez a atividade; a 2ª (só em "seguiu") é
    // quem foi seguido. Sem username não existe página: fica só o texto.
    let nomesDesenhados = 0;
    const negrito = (chunks: ReactNode) => {
      const pessoa = nomesDesenhados === 0 ? item.actor : item.target;
      const usuario = pessoa?.username ?? null;
      nomesDesenhados += 1;

      return (
        <strong className="font-bold text-texto">
          {usuario ? (
            <Link href={`/u/${usuario}`} className="hover:underline">
              {chunks}
            </Link>
          ) : (
            chunks
          )}
          {pessoa && pessoa.papel !== "USUARIO" && (
            <span className="ml-1">
              <SeloDeCargo papel={pessoa.papel} />
            </span>
          )}
        </strong>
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
      nome: primeiroNome,
      jogo: item.game?.title ?? "",
      alvo: item.target?.name.split(" ")[0] ?? "",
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
      id: item.id,
      avaliacao: item.rating != null,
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
              <time
                dateTime={(item.happenedAt ?? item.createdAt).toISOString()}
                className="text-xs text-texto-suave"
              >
                {item.happenedAt
                  ? format.dateTime(item.happenedAt, {
                      dateStyle: "medium",
                      timeZone: "UTC",
                    })
                  : format.relativeTime(item.createdAt, agora)}
              </time>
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
                  className="h-24 w-[72px] rounded-xl object-cover"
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

  return (
    <section aria-labelledby="feed-titulo">
      {itens.length > 0 ? (
        <FiltroDoFeed
          titulo={t("feed")}
          rotuloTudo={t("feedTudo")}
          rotuloAvaliacoes={t("feedAvaliacoes")}
          textoSemAvaliacoes={t("feedSemAvaliacoes")}
          itens={itens}
        />
      ) : (
        <>
          <h2 id="feed-titulo" className="font-display text-xl font-bold">
            {t("feed")}
          </h2>
          <div className="mt-3 rounded-cartao bg-cartao p-5">
            <p className="text-sm text-texto-suave">
              {sessao ? t("atividadeVazio") : t("atividadeEntrar")}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
