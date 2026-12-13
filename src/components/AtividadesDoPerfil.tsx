import type { ReactNode } from "react";
import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { agruparAtividades } from "@/lib/agrupar-atividades";
import { urlCapa } from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { ChipNota } from "./ChipNota";
import { DetalhesDaAtividade } from "./DetalhesDaAtividade";
import { HistoricoDaAtividade } from "./HistoricoDaAtividade";
import { ListaComVerMais } from "./ListaComVerMais";

// "Atividades": tudo o que a pessoa fez, da mais nova para a mais velha.
// Quem chama já barrou o perfil privado. Aqui valem as outras regras para visitantes:
// atividade desligada = nada; biblioteca privada = nada que fale de jogos.
export async function AtividadesDoPerfil({
  pessoaId,
  souEu,
}: {
  pessoaId: string;
  souEu: boolean;
}) {
  const [t, tInicio, format, pessoa] = await Promise.all([
    getTranslations("PerfilPublico"),
    getTranslations("Inicio"),
    getFormatter(),
    prisma.user.findUnique({
      where: { id: pessoaId },
      select: { activityPublic: true, libraryPublic: true },
    }),
  ]);
  if (!pessoa || (!souEu && !pessoa.activityPublic)) return null;

  const atividades = await prisma.activity.findMany({
    where: {
      actorId: pessoaId,
      ...(souEu ? {} : { isPublic: true }),
      ...(souEu || pessoa.libraryPublic ? {} : { gameId: null }),
    },
    orderBy: { createdAt: "desc" },
    take: 150,
    select: {
      id: true,
      type: true,
      status: true,
      rating: true,
      isPublic: true,
      createdAt: true,
      happenedAt: true,
      actorId: true,
      gameId: true,
      feelingPrefix: true,
      feelingEmoji: true,
      feelingText: true,
      comment: true,
      actor: { select: { name: true, username: true } },
      game: { select: { title: true, slug: true, coverImageId: true } },
      target: { select: { name: true, username: true } },
    },
  });

  if (atividades.length === 0) return null;

  // Depois das leituras do banco, para o Cache Components aceitar o "agora"
  const agora = new Date();
  const grupos = agruparAtividades(atividades).slice(0, 50);

  const itens = grupos.map(({ principal: item, anteriores }) => {
    // Tags das frases: <n> nome de pessoa, <j> nome do jogo.
    // A 1ª <n> é quem fez; a 2ª (só em "seguiu") é quem foi seguido.
    let nomesDesenhados = 0;
    const negrito = (chunks: ReactNode) => {
      const usuario =
        nomesDesenhados === 0 ? item.actor.username : item.target?.username;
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
      nome: item.actor.name.split(" ")[0],
      jogo: item.game?.title ?? "",
      alvo: item.target?.name.split(" ")[0] ?? "",
      n: negrito,
      j: linkDoJogo,
    };

    // Um tipo novo de atividade (ex.: postagem) entra como mais um caso aqui
    let frase: ReactNode;
    if (item.type === "FOLLOWED") {
      frase = tInicio.rich("atividade.seguiu", valores);
    } else if (item.type === "RATED") {
      frase = tInicio.rich("atividade.avaliou", valores);
    } else if (item.status) {
      frase = tInicio.rich(`atividade.status.${item.status}`, valores);
    } else {
      frase = tInicio.rich("atividade.atualizou", valores);
    }

    return {
      id: item.id,
      conteudo: (
        <div className="flex items-center gap-3">
          {item.game?.coverImageId ? (
            <Link href={`/jogos/${item.game.slug}`} className="shrink-0">
              <Image
                src={urlCapa(item.game.coverImageId, "t_cover_small")}
                alt=""
                width={40}
                height={52}
                className="h-[52px] w-10 rounded-lg object-cover"
              />
            </Link>
          ) : (
            <span className="h-[52px] w-10 shrink-0 rounded-lg bg-cartao-2" />
          )}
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
                : format.dateTime(item.createdAt, {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "America/Sao_Paulo",
                  })}
            </time>
            {!item.isPublic && (
              <span className="text-xs text-texto-suave">
                {" · "}
                {t("soVoceVe")}
              </span>
            )}
            <DetalhesDaAtividade
              comeco={item.feelingPrefix}
              emoji={item.feelingEmoji}
              sentimento={item.feelingText}
              comentario={item.comment}
            />
            <HistoricoDaAtividade itens={anteriores} agora={agora} />
          </div>
          {item.rating != null && (
            <ChipNota nota={item.rating} estrelas />
          )}
        </div>
      ),
    };
  });

  return (
    <section aria-labelledby="atividades-titulo" className="flex flex-col gap-3">
      <h2 id="atividades-titulo" className="font-display text-lg font-bold">
        {t("atividadesTitulo")}
      </h2>
      <ListaComVerMais itens={itens} rotuloVerMais={t("atividadesVerMais")} />
    </section>
  );
}
