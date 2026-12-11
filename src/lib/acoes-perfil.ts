"use server";

import { lerBordaDeAvatar } from "@/lib/bordas-de-avatar";
import { lerCapa, textoDaCapa } from "@/lib/capa-do-perfil";
import { consultarIgdb } from "@/lib/igdb";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// Lê a bio do usuário logado (usada para preencher o formulário)
export async function buscarMinhaBio(): Promise<string> {
  const sessao = await obterSessao();
  if (!sessao) return "";

  const usuario = await prisma.user.findUnique({
    where: { id: sessao.user.id },
    select: { bio: true },
  });

  return usuario?.bio ?? "";
}

// Salva a bio do usuário logado. Vazio apaga o texto.
export async function salvarMinhaBio(texto: string): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false };

  // Limite de caracteres (o formulário tem o mesmo valor)
  const limite = 160;

  // Remove caracteres de controle e espaços nas pontas
  const limpo = String(texto)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim();

  // Conta por caractere (emoji conta como 1), não por byte
  if ([...limpo].length > limite) return { ok: false };

  await prisma.user.update({
    where: { id: sessao.user.id },
    data: { bio: limpo === "" ? null : limpo },
  });

  return { ok: true };
}

// Escolhe a borda da foto do usuário logado. null tira a borda.
// A chave vem do navegador, então é validada contra a lista fixa do código.
export async function definirBordaDoAvatar(
  borda: string | null,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false };

  const valida = borda === null ? null : lerBordaDeAvatar(borda);
  if (borda !== null && valida === null) return { ok: false };

  await prisma.user.update({
    where: { id: sessao.user.id },
    data: { bordaDoAvatar: valida },
  });

  return { ok: true };
}

// Lê a capa atual do usuário logado (para o seletor mostrar o que está valendo).
// Se for arte de jogo, devolve também o jogo, para mostrar o nome.
export async function buscarMinhaCapa(): Promise<{
  capa: string | null;
  jogo: { id: number; title: string; coverImageId: string | null } | null;
}> {
  const sessao = await obterSessao();
  if (!sessao) return { capa: null, jogo: null };

  const usuario = await prisma.user.findUnique({
    where: { id: sessao.user.id },
    select: { capa: true },
  });
  const lida = lerCapa(usuario?.capa);
  if (!lida) return { capa: null, jogo: null };

  // Gradiente e arte oficial não têm jogo para buscar no banco
  if (lida.tipo !== "jogo") return { capa: textoDaCapa(lida), jogo: null };

  const jogo = await prisma.game.findUnique({
    where: { id: lida.jogoId },
    select: { id: true, title: true, coverImageId: true },
  });
  return { capa: textoDaCapa(lida), jogo };
}

// Escolhe a capa do perfil do usuário logado: "grad:<chave>" ou "jogo:<id>".
// O texto vem do navegador, então é validado; e a arte de um jogo só vale se o
// jogo estiver na biblioteca da própria pessoa.
export async function definirCapaDoPerfil(
  texto: string,
): Promise<{ ok: boolean }> {
  const sessao = await obterSessao();
  if (!sessao) return { ok: false };

  const lida = lerCapa(texto);
  if (!lida) return { ok: false };

  if (lida.tipo === "jogo") {
    const naBiblioteca = await prisma.libraryEntry.findFirst({
      where: { userId: sessao.user.id, gameId: lida.jogoId },
      select: { gameId: true },
    });
    if (!naBiblioteca) return { ok: false };
  }

  await prisma.user.update({
    where: { id: sessao.user.id },
    data: { capa: textoDaCapa(lida) },
  });

  return { ok: true };
}

// Artes oficiais e prints de um jogo da biblioteca da própria pessoa, vindos do IGDB.
// O banco não guarda essas imagens, então a busca é feita só na hora de escolher.
export async function buscarArtesDoJogo(
  jogoId: number,
): Promise<{ id: string; tipo: "arte" | "print" }[]> {
  const sessao = await obterSessao();
  if (!sessao || !Number.isInteger(jogoId)) return [];

  // Só jogos da própria biblioteca (também evita gastar a cota do IGDB à toa)
  const entrada = await prisma.libraryEntry.findFirst({
    where: { userId: sessao.user.id, gameId: jogoId },
    select: { game: { select: { igdbId: true } } },
  });
  if (!entrada) return [];

  try {
    const [jogo] = await consultarIgdb<
      {
        artworks?: { image_id: string }[];
        screenshots?: { image_id: string }[];
      }[]
    >(
      "games",
      `fields artworks.image_id, screenshots.image_id; where id = ${entrada.game.igdbId};`,
    );

    return [
      ...(jogo?.artworks ?? []).slice(0, 12).map((a) => ({
        id: a.image_id,
        tipo: "arte" as const,
      })),
      ...(jogo?.screenshots ?? []).slice(0, 12).map((a) => ({
        id: a.image_id,
        tipo: "print" as const,
      })),
    ];
  } catch {
    return [];
  }
}
