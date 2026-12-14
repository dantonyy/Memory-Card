"use server";

import { revalidatePath } from "next/cache";
import { ehAdmin } from "./admin";
import {
  TAMANHO_DAS_NOVIDADES,
  TAMANHO_DA_VERSAO,
  TAMANHO_DO_TITULO,
} from "./novidades";
import { prisma } from "./prisma";
import { obterSessao } from "./sessao";

export async function publicarNovidade(
  versao: string,
  titulo: string,
  texto: string,
): Promise<{ ok: boolean }> {
  if (!(await ehAdmin())) return { ok: false };
  if ([versao, titulo, texto].some((v) => typeof v !== "string")) {
    return { ok: false };
  }
  const version = versao.trim().slice(0, TAMANHO_DA_VERSAO);
  const title = titulo.trim().slice(0, TAMANHO_DO_TITULO);
  const body = texto.trim().slice(0, TAMANHO_DAS_NOVIDADES);
  if (!version || !title || !body) return { ok: false };

  const sessao = await obterSessao();
  await prisma.siteUpdate.create({
    data: { version, title, body, authorId: sessao?.user.id },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function apagarNovidade(id: number): Promise<{ ok: boolean }> {
  if (!(await ehAdmin()) || !Number.isInteger(id)) return { ok: false };
  await prisma.siteUpdate.deleteMany({ where: { id } });
  revalidatePath("/", "layout");
  return { ok: true };
}

// A pessoa fechou a janela: não abre de novo para esta novidade
export async function marcarNovidadeVista(id: number): Promise<void> {
  const sessao = await obterSessao();
  if (!sessao || !Number.isInteger(id)) return;
  const existe = await prisma.siteUpdate.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existe) return;
  await prisma.user.update({
    where: { id: sessao.user.id },
    data: { seenUpdateId: id },
  });
}
