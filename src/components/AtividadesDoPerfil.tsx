import type { ReactNode } from "react";
import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { agruparAtividades } from "@/lib/agrupar-atividades";
import { ehModerador } from "@/lib/admin";
import { buscarPostagens } from "@/lib/buscar-postagens";
import { urlCapa } from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { AbasDeAtividades } from "./AbasDeAtividades";
import { ChipNota } from "./ChipNota";
import { DetalhesDaAtividade } from "./DetalhesDaAtividade";
import { EstadoVazio } from "./EstadoVazio";
import { HistoricoDaAtividade } from "./HistoricoDaAtividade";
import { itensDasPostagens } from "./itensDasPostagens";
import { ListaComVerMais } from "./ListaComVerMais";

// Cartão de cada item da lista (o mesmo da Comunidade)
const CARTAO = "vidro rounded-[22px] border border-luz p-4 md:p-5";
import { arroba } from "@/lib/arroba";
import { NomeDaPessoa } from "./NomeDaPessoa";

// "Atividades" (o que a pessoa fez) e "Publicações" (o que ela escreveu).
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
      select: {
        name: true,
        username: true,
        activityPublic: true,
        libraryPublic: true,
      },
    }),
  ]);
  if (!pessoa) return null;

  // Publicações são sempre de propósito: não dependem de "Mostrar minha atividade"
  const veAtividades = souEu || pessoa.activityPublic;
  const sessao = await obterSessao();
  const meuId = sessao?.user.id ?? null;
  // Guardados e Respondidas são só do próprio dono
  const [postagens, moderador, guardadas, respondidas] = await Promise.all([
    buscarPostagens(meuId, { authorId: pessoaId }),
    ehModerador(),
    souEu
      ? buscarPostagens(meuId, { votes: { some: { userId: pessoaId } } })
      : [],
    souEu
      ? buscarPostagens(meuId, {
          replies: { some: { authorId: pessoaId, hiddenAt: null } },
        })
      : [],
  ]);

  const atividades = !veAtividades ? [] : await prisma.activity.findMany({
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

  const nome = arroba(pessoa);
  if (
    atividades.length === 0 &&
    postagens.length === 0 &&
    guardadas.length === 0 &&
    respondidas.length === 0
  ) {
    return (
      <EstadoVazio
        icone="comunidade"
        titulo={souEu ? t("vazioMeuTitulo") : t("vazioTitulo", { nome })}
        texto={souEu ? t("vazioMeuTexto") : t("vazioTexto")}
        acao={
          souEu
            ? { href: "/comunidade", rotulo: t("vazioMeuBotao") }
            : undefined
        }
      />
    );
  }

  // Depois das leituras do banco, para o Cache Components aceitar o "agora"
  const agora = new Date();
  const grupos = agruparAtividades(atividades).slice(0, 50);

  const itens = grupos.map(({ principal: item, anteriores }) => {
    // Tags das frases: <n> nome de pessoa, <j> nome do jogo.
    // A 1ª <n> é quem fez; a 2ª (só em "seguiu") é quem foi seguido.
    let nomesDesenhados = 0;
    const negrito = (chunks: ReactNode) => {
      const pessoa = nomesDesenhados === 0 ? item.actor : item.target;
      nomesDesenhados += 1;

      return pessoa ? (
        <NomeDaPessoa name={pessoa.name} username={pessoa.username} />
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

  const [itensPublicados, itensGuardados, itensRespondidos] = await Promise.all(
    [
      itensDasPostagens(postagens, { meuId, moderador }),
      itensDasPostagens(guardadas, { meuId, moderador }),
      // Já abertas, para a pessoa ver o que respondeu
      itensDasPostagens(respondidas, { meuId, moderador, abertas: true }),
    ],
  );
  const abaDePublicacoes = {
    chave: "publicacoes",
    rotulo: t("publicacoesTitulo"),
    conteudo:
      itensPublicados.length > 0 ? (
        <ListaComVerMais
          itens={itensPublicados}
          rotuloVerMais={t("atividadesVerMais")}
          classeDoItem={CARTAO}
        />
      ) : (
        <EstadoVazio
          icone="comunidade"
          titulo={t("semPublicacoes")}
          acao={
            souEu
              ? { href: "/comunidade", rotulo: t("vazioMeuBotao") }
              : undefined
          }
        />
      ),
  };
  const abaDeAtividades = {
    chave: "atividades",
    rotulo: t("atividadesTitulo"),
    conteudo:
      itens.length > 0 ? (
        <ListaComVerMais
          itens={itens}
          rotuloVerMais={t("atividadesVerMais")}
          classeDoItem={CARTAO}
        />
      ) : (
        <EstadoVazio icone="jogos" titulo={t("semAtividades")} />
      ),
  };

  // Abas que só o dono vê
  const abaPrivada = (
    chave: string,
    rotulo: string,
    lista: typeof itensPublicados,
    vazio: string,
  ) => ({
    chave,
    rotulo,
    conteudo: (
      <>
        <p className="text-xs text-texto-suave">{t("soVoceVeAba")}</p>
        {lista.length > 0 ? (
          <ListaComVerMais
            itens={lista}
            rotuloVerMais={t("atividadesVerMais")}
            classeDoItem={CARTAO}
          />
        ) : (
          <EstadoVazio icone="comunidade" titulo={vazio} />
        )}
      </>
    ),
  });

  return (
    <AbasDeAtividades
      // Sem publicações, abre direto nas atividades
      inicial={
        itensPublicados.length === 0 && itens.length > 0
          ? "atividades"
          : "publicacoes"
      }
      abas={[
        abaDePublicacoes,
        ...(veAtividades ? [abaDeAtividades] : []),
        ...(souEu
          ? [
              abaPrivada(
                "guardados",
                t("guardadosTitulo"),
                itensGuardados,
                t("semGuardados"),
              ),
              abaPrivada(
                "respondidas",
                t("respondidasTitulo"),
                itensRespondidos,
                t("semRespondidas"),
              ),
            ]
          : []),
      ]}
    />
  );
}
