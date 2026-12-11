import { del, put } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Foto do perfil: POST envia (campo "foto" de um formulário), DELETE remove.
// Quem é a pessoa vem sempre da sessão; o navegador não escolhe de quem é a foto.

const TAMANHO_MAXIMO = 2 * 1024 * 1024; // 2 MB

// Descobre o tipo pelos primeiros bytes do arquivo, sem confiar no que o navegador diz
function detectarTipo(b: Uint8Array): { tipo: string; ext: string } | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return { tipo: "image/jpeg", ext: "jpg" };
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 8 && png.every((byte, i) => b[i] === byte)) {
    return { tipo: "image/png", ext: "png" };
  }
  const texto = (inicio: number, fim: number) =>
    String.fromCharCode(...b.slice(inicio, fim));
  if (b.length >= 12 && texto(0, 4) === "RIFF" && texto(8, 12) === "WEBP") {
    return { tipo: "image/webp", ext: "webp" };
  }
  return null;
}

// Só apaga do Blob arquivos que estão lá (a foto do Discord, por exemplo, não é nossa)
function ehDoBlob(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    return new URL(url).hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}

function erro(codigo: string, status: number) {
  return NextResponse.json({ ok: false, erro: codigo }, { status });
}

export async function POST(request: Request) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) return erro("NAO_AUTORIZADO", 401);

  let arquivo: File | null = null;
  try {
    const formulario = await request.formData();
    const campo = formulario.get("foto");
    if (campo instanceof File) arquivo = campo;
  } catch {
    return erro("SEM_ARQUIVO", 400);
  }
  if (!arquivo || arquivo.size === 0) return erro("SEM_ARQUIVO", 400);
  if (arquivo.size > TAMANHO_MAXIMO) return erro("TAMANHO", 413);

  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const tipo = detectarTipo(bytes);
  if (!tipo) return erro("TIPO", 415);

  try {
    const blob = await put(`avatares/${sessao.user.id}.${tipo.ext}`, arquivo, {
      access: "public",
      addRandomSuffix: true,
      contentType: tipo.tipo,
    });

    await prisma.user.update({
      where: { id: sessao.user.id },
      data: { image: blob.url },
    });

    // A foto antiga (se estava no Blob) deixa de ocupar espaço
    if (ehDoBlob(sessao.user.image)) {
      await del(sessao.user.image).catch(() => {});
    }

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, url: blob.url });
  } catch {
    return erro("FALHA", 500);
  }
}

export async function DELETE() {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) return erro("NAO_AUTORIZADO", 401);

  try {
    await prisma.user.update({
      where: { id: sessao.user.id },
      data: { image: null },
    });
    if (ehDoBlob(sessao.user.image)) {
      await del(sessao.user.image).catch(() => {});
    }
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch {
    return erro("FALHA", 500);
  }
}
