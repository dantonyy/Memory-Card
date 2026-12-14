"use server";

import { revalidatePath } from "next/cache";
import { ehAdmin } from "./admin";
import {
  ANDAMENTOS,
  ENVIOS_POR_HORA,
  TAMANHO_DA_PAGINA,
  TAMANHO_DA_RESPOSTA,
  TAMANHO_DA_VERSAO_DO_ENVIO,
  TAMANHO_DO_ENVIO,
  TIPOS_DE_ENVIO,
  type Andamento,
  type TipoDeEnvio,
} from "./envios";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

type Resultado = { ok: boolean; muitos?: boolean };

export async function enviarMensagem(
  tipo: TipoDeEnvio,
  texto: string,
  pagina: string,
  publico: boolean,
): Promise<Resultado> {
  const sessao = await obterSessao();
  if (!sessao || !TIPOS_DE_ENVIO.includes(tipo)) return { ok: false };
  if (typeof texto !== "string" || typeof pagina !== "string") {
    return { ok: false };
  }
  const body = texto.trim().slice(0, TAMANHO_DO_ENVIO);
  if (!body) return { ok: false };

  const userId = sessao.user.id;
  const recentes = await prisma.feedback.count({
    where: { userId, createdAt: { gt: new Date(Date.now() - 3_600_000) } },
  });
  if (recentes >= ENVIOS_POR_HORA) return { ok: false, muitos: true };

  await prisma.feedback.create({
    data: {
      userId,
      type: tipo,
      body,
      page:
        tipo === "BUG"
          ? pagina.trim().slice(0, TAMANHO_DA_PAGINA) || null
          : null,
      // Bug pode descrever uma falha de segurança: nunca vai para o mural
      isPublic: tipo !== "BUG" && publico === true,
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function apoiarEnvio(id: number): Promise<Resultado> {
  const sessao = await obterSessao();
  if (!sessao || !Number.isInteger(id)) return { ok: false };
  const envio = await prisma.feedback.findFirst({
    where: { id, isPublic: true, hiddenAt: null },
    select: { userId: true },
  });
  // Ninguém apoia o próprio envio
  if (!envio || envio.userId === sessao.user.id) return { ok: false };

  const chave = { feedbackId: id, userId: sessao.user.id };
  const { count } = await prisma.feedbackVote.deleteMany({ where: chave });
  if (count === 0) {
    await prisma.feedbackVote.createMany({
      data: [chave],
      skipDuplicates: true,
    });
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

// Só o próprio autor apaga o que enviou
export async function apagarEnvio(id: number): Promise<Resultado> {
  const sessao = await obterSessao();
  if (!sessao || !Number.isInteger(id)) return { ok: false };
  await prisma.feedback.deleteMany({ where: { id, userId: sessao.user.id } });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function responderEnvio(
  id: number,
  andamento: Andamento,
  resposta: string,
  versao: string,
): Promise<Resultado> {
  if (!(await ehAdmin()) || !Number.isInteger(id)) return { ok: false };
  if (
    !ANDAMENTOS.includes(andamento) ||
    typeof resposta !== "string" ||
    typeof versao !== "string"
  ) {
    return { ok: false };
  }
  const reply = resposta.trim().slice(0, TAMANHO_DA_RESPOSTA) || null;
  // A versão só faz sentido no que foi acatado
  const version =
    andamento === "DONE"
      ? versao.trim().slice(0, TAMANHO_DA_VERSAO_DO_ENVIO) || null
      : null;
  const envio = await prisma.feedback.findUnique({
    where: { id },
    select: { status: true, reply: true, version: true },
  });
  if (!envio) return { ok: false };
  // Sem mudança, não avisa a pessoa de novo
  if (
    envio.status === andamento &&
    envio.reply === reply &&
    envio.version === version
  ) {
    return { ok: true };
  }

  await prisma.feedback.update({
    where: { id },
    data: {
      status: andamento,
      reply,
      version,
      answeredAt: new Date(),
      seenByUser: false,
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function definirNoMural(
  id: number,
  visivel: boolean,
): Promise<Resultado> {
  if (!(await ehAdmin()) || !Number.isInteger(id)) return { ok: false };
  await prisma.feedback.updateMany({
    where: { id, isPublic: true },
    data: { hiddenAt: visivel ? null : new Date() },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}
