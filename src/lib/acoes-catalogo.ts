"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { consultarIgdb } from "@/lib/igdb";
import { TIPOS_DE_JOGO } from "@/lib/igdb-config";
import { importarJogo } from "@/lib/importar-jogo";
import { prisma } from "@/lib/prisma";

// Traz um jogo do IGDB para o nosso catálogo (só para quem está logado)
export async function adicionarJogoAoCatalogo(igdbId: number) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) return { ok: false as const };

  // O número vem do navegador: precisa ser inteiro e positivo
  if (!Number.isInteger(igdbId) || igdbId <= 0) return { ok: false as const };

  try {
    const existente = await prisma.game.findUnique({
      where: { igdbId },
      select: { slug: true },
    });
    if (existente) return { ok: true as const, slug: existente.slug };

    // Confirma no IGDB que é um jogo de um tipo aceito (e não, por exemplo, um DLC)
    const [valido] = await consultarIgdb<{ id: number }[]>(
      "games",
      `fields id; where id = ${igdbId} & game_type = (${TIPOS_DE_JOGO.join(", ")});`,
    );
    if (!valido) return { ok: false as const };

    const jogo = await importarJogo(igdbId);
    return { ok: true as const, slug: jogo.slug };
  } catch {
    return { ok: false as const };
  }
}
