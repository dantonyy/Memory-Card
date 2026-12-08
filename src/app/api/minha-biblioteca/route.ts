import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// Busca dentro da biblioteca de quem está logado (para escolher os favoritos da vitrine).
// Dado pessoal: exige sessão e nunca devolve a biblioteca de outra pessoa.
export async function GET(request: Request) {
  const sessao = await obterSessao();
  if (!sessao) return Response.json({ jogos: [] }, { status: 401 });

  const consulta =
    new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";

  const entradas = await prisma.libraryEntry.findMany({
    where: {
      userId: sessao.user.id,
      ...(consulta
        ? { game: { title: { contains: consulta, mode: "insensitive" } } }
        : {}),
    },
    // Sem texto: os jogos mexidos mais recentemente; com texto: ordem alfabética
    orderBy: consulta ? { game: { title: "asc" } } : { updatedAt: "desc" },
    take: 8,
    select: { game: { select: { id: true, title: true, coverImageId: true } } },
  });

  return Response.json({ jogos: entradas.map((entrada) => entrada.game) });
}
