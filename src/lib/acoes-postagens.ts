"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { ehModerador } from "./admin";
import { validarCorpo, type CorpoDaPostagem } from "./corpo-da-postagem";
import { GENEROS, PLATAFORMAS } from "./catalogo";
import { filtroDeVisibilidade } from "./buscar-postagens";
import { fecharDenunciasDoApagado } from "./fechar-denuncias";
import {
  extrairIcones,
  extrairMencoes,
  MAX_ICONES_POR_TEXTO,
  TAGS_DE_POSTAGEM,
  TAMANHO_DA_POSTAGEM,
  TAMANHO_DA_RESPOSTA,
  TAMANHO_DO_TITULO,
} from "./postagens";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";
import { idDoTema } from "./temas";

// Contra enxurrada: no máximo 5 publicações a cada 5 minutos
const LIMITE = 5;
const JANELA_MS = 5 * 60 * 1000;

export type ResultadoPostagem =
  | { ok: true }
  | { ok: false; erro: "login" | "invalido" | "devagar" | "plataforma" };

// O que dá para marcar ao publicar. Com um jogo, só as plataformas dele.
export async function opcoesDeEtiqueta(
  gameId: number | null,
): Promise<{ generos: string[]; plataformas: string[] }> {
  let ids: Set<number> | null = null;
  if (gameId !== null && Number.isInteger(gameId)) {
    const jogo = await prisma.game.findUnique({
      where: { id: gameId },
      select: { platforms: { select: { id: true } } },
    });
    ids = new Set(jogo?.platforms.map((p) => p.id) ?? []);
  }
  return {
    generos: GENEROS.map((item) => item.chave),
    plataformas: PLATAFORMAS.filter((item) => !ids || ids.has(item.id)).map(
      (item) => item.chave,
    ),
  };
}

export async function criarPostagem(dados: {
  titulo?: string | null;
  // Texto formatado do editor; quando vem, o "texto" é refeito a partir dele
  corpo?: unknown;
  texto: string;
  gameId: number | null;
  tag: string | null;
  genero?: string | null;
  plataforma?: string | null;
}): Promise<ResultadoPostagem> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };

  let texto = typeof dados?.texto === "string" ? dados.texto.trim() : "";
  let corpo: CorpoDaPostagem | null = null;
  if (dados?.corpo != null) {
    const conferido = validarCorpo(dados.corpo);
    if (!conferido.ok) return { ok: false, erro: "invalido" };
    corpo = conferido.corpo;
    texto = conferido.texto;
  }
  if (!texto || texto.length > TAMANHO_DA_POSTAGEM) {
    return { ok: false, erro: "invalido" };
  }

  const tituloBruto = typeof dados?.titulo === "string" ? dados.titulo.trim() : "";
  if (tituloBruto.length > TAMANHO_DO_TITULO) {
    return { ok: false, erro: "invalido" };
  }
  // Vazio vale como "sem título"
  const titulo = tituloBruto || null;

  let gameId: number | null = null;
  if (dados.gameId !== null) {
    if (!Number.isInteger(dados.gameId)) return { ok: false, erro: "invalido" };
    const jogo = await prisma.game.findUnique({
      where: { id: dados.gameId },
      select: { id: true },
    });
    if (!jogo) return { ok: false, erro: "invalido" };
    gameId = jogo.id;
  }
  // Ícones no texto: têm de existir e ser do jogo da publicação
  const idsDeIcones = extrairIcones(texto);
  if (idsDeIcones.length > 0) {
    if (idsDeIcones.length > MAX_ICONES_POR_TEXTO || gameId === null) {
      return { ok: false, erro: "invalido" };
    }
    const validos = await prisma.gameIcon.count({
      where: { id: { in: idsDeIcones }, gameId },
    });
    if (validos !== idsDeIcones.length) return { ok: false, erro: "invalido" };
  }
  const tag = TAGS_DE_POSTAGEM.find((valor) => valor === dados.tag) ?? null;
  const genreId = idDoTema("genero", dados.genero);
  const platformId = idDoTema("plataforma", dados.plataforma);
  // O jogo precisa ter saído na plataforma marcada
  if (gameId !== null && platformId !== null) {
    const saiu = await prisma.game.findFirst({
      where: { id: gameId, platforms: { some: { id: platformId } } },
      select: { id: true },
    });
    if (!saiu) return { ok: false, erro: "plataforma" };
  }

  const authorId = sessao.user.id;
  const recentes = await prisma.post.count({
    where: { authorId, createdAt: { gte: new Date(Date.now() - JANELA_MS) } },
  });
  if (recentes >= LIMITE) return { ok: false, erro: "devagar" };

  const post = await prisma.post.create({
    data: {
      authorId,
      title: titulo,
      text: texto,
      body: corpo ? (corpo as unknown as Prisma.InputJsonValue) : undefined,
      gameId,
      tag,
      genreId,
      platformId,
    },
    select: { id: true },
  });
  await notificar({ actorId: authorId, postId: post.id, texto });

  revalidatePath("/", "layout");

  return { ok: true };
}

// Quem escreveu apaga; o administrador também, para moderar
export async function apagarPostagem(id: number): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao || !Number.isInteger(id)) return { ok: false };

  const moderador = await ehModerador();
  const onde = { id, ...(moderador ? {} : { authorId: sessao.user.id }) };
  // Só fecha as denúncias se a pessoa pode mesmo apagar
  if (await prisma.post.findFirst({ where: onde, select: { id: true } })) {
    await fecharDenunciasDoApagado({ postId: id });
  }
  const { count } = await prisma.post.deleteMany({ where: onde });

  revalidatePath("/", "layout");

  return { ok: count > 0 };
}

// Avisa quem foi marcado com @ e, numa resposta, o autor da publicação
// (sem "export": num arquivo "use server", o que é exportado vira endereço público)
async function notificar({
  actorId,
  postId,
  replyId,
  respondido,
  texto,
}: {
  actorId: string;
  postId: number;
  replyId?: number;
  // Autor da resposta que foi respondida, num fio
  respondido?: string;
  texto: string;
}) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { authorId: true, author: { select: { profilePublic: true } } },
  });
  if (!post) return;

  const destinos = new Map<string, "MENTION" | "REPLY">();
  const nomes = extrairMencoes(texto).slice(0, 10);
  if (nomes.length > 0) {
    const marcados = await prisma.user.findMany({
      where: { username: { in: nomes } },
      select: { id: true },
    });
    for (const pessoa of marcados) destinos.set(pessoa.id, "MENTION");
  }
  if (respondido) destinos.set(respondido, "MENTION");
  if (replyId) destinos.set(post.authorId, "REPLY");
  destinos.delete(actorId);

  // Perfil privado: quem não pode ver a publicação não é avisado
  if (!post.author.profilePublic && destinos.size > 0) {
    const aceitos = await prisma.follow.findMany({
      where: {
        followingId: post.authorId,
        followerId: { in: [...destinos.keys()] },
        status: "ACCEPTED",
      },
      select: { followerId: true },
    });
    const podem = new Set([post.authorId, ...aceitos.map((f) => f.followerId)]);
    for (const id of destinos.keys()) {
      if (!podem.has(id)) destinos.delete(id);
    }
  }
  if (destinos.size === 0) return;

  await prisma.notification.createMany({
    data: [...destinos].map(([userId, type]) => ({
      userId,
      actorId,
      type,
      postId,
      replyId,
    })),
  });
}

// A publicação existe e eu posso vê-la?
async function podeVer(postId: number, meuId: string) {
  if (!Number.isInteger(postId)) return false;
  const post = await prisma.post.findFirst({
    where: { id: postId, ...filtroDeVisibilidade(meuId) },
    select: { id: true },
  });
  return post !== null;
}

export async function criarResposta(
  postId: number,
  resposta: string,
  respostaId: number | null = null,
): Promise<ResultadoPostagem> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false, erro: "login" };
  const authorId = sessao.user.id;

  const texto = typeof resposta === "string" ? resposta.trim() : "";
  if (
    !texto ||
    texto.length > TAMANHO_DA_RESPOSTA ||
    !(await podeVer(postId, authorId))
  ) {
    return { ok: false, erro: "invalido" };
  }

  // Ícones na resposta: têm de existir e ser do jogo da publicação
  const idsDeIcones = extrairIcones(texto);
  if (idsDeIcones.length > 0) {
    const publicacao = await prisma.post.findUnique({
      where: { id: postId },
      select: { gameId: true },
    });
    if (
      idsDeIcones.length > MAX_ICONES_POR_TEXTO ||
      publicacao?.gameId == null ||
      (await prisma.gameIcon.count({
        where: { id: { in: idsDeIcones }, gameId: publicacao.gameId },
      })) !== idsDeIcones.length
    ) {
      return { ok: false, erro: "invalido" };
    }
  }

  const recentes = await prisma.postReply.count({
    where: { authorId, createdAt: { gte: new Date(Date.now() - JANELA_MS) } },
  });
  if (recentes >= LIMITE * 4) return { ok: false, erro: "devagar" };

  // Resposta a uma resposta: fica no fio da primeira (um nível só)
  let parentId: number | null = null;
  let respondido: string | undefined;
  if (respostaId !== null) {
    if (!Number.isInteger(respostaId)) return { ok: false, erro: "invalido" };
    const alvo = await prisma.postReply.findFirst({
      where: { id: respostaId, postId, hiddenAt: null },
      select: { id: true, parentId: true, authorId: true },
    });
    if (!alvo) return { ok: false, erro: "invalido" };
    parentId = alvo.parentId ?? alvo.id;
    respondido = alvo.authorId;
  }

  const criada = await prisma.postReply.create({
    data: { postId, authorId, text: texto, parentId },
    select: { id: true },
  });
  await notificar({
    actorId: authorId,
    postId,
    replyId: criada.id,
    respondido,
    texto,
  });

  revalidatePath("/", "layout");

  return { ok: true };
}

export async function apagarResposta(id: number): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao || !Number.isInteger(id)) return { ok: false };

  const moderador = await ehModerador();
  const onde = { id, ...(moderador ? {} : { authorId: sessao.user.id }) };
  if (await prisma.postReply.findFirst({ where: onde, select: { id: true } })) {
    await fecharDenunciasDoApagado({ replyId: id });
  }
  const { count } = await prisma.postReply.deleteMany({ where: onde });

  revalidatePath("/", "layout");

  return { ok: count > 0 };
}

// Dá ou tira o upvote
export async function alternarVoto(postId: number): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false };
  const userId = sessao.user.id;
  if (!(await podeVer(postId, userId))) return { ok: false };

  const { count } = await prisma.postVote.deleteMany({
    where: { postId, userId },
  });
  if (count === 0) {
    await prisma.postVote.createMany({
      data: [{ postId, userId }],
      skipDuplicates: true,
    });
  }

  revalidatePath("/", "layout");

  return { ok: true };
}
