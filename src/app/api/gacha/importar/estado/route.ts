// O script consulta o andamento da importação. O código vai num cabeçalho
// (x-codigo), não na URL, porque URLs costumam ser registradas em logs.

import { codigoParecido, hashDoCodigo } from "@/lib/importacao-gacha";
import { prisma } from "@/lib/prisma";

const SEM_CACHE = { "Cache-Control": "no-store" };

// Se o servidor reiniciar no meio de uma importação, a sessão fica parada:
// depois deste tempo sem andar, ela é dada como falha
const PARADA_APOS_MS = 10 * 60 * 1000;

export async function GET(request: Request) {
  const codigo = request.headers.get("x-codigo");
  if (!codigoParecido(codigo)) {
    return Response.json(
      { erro: "codigo-invalido" },
      { status: 400, headers: SEM_CACHE },
    );
  }

  const codeHash = hashDoCodigo(codigo);
  const sessao = await prisma.gachaImportSession.findUnique({
    where: { codeHash },
    select: {
      status: true,
      errorCode: true,
      currentBanner: true,
      pagesRead: true,
      pullsRead: true,
      pullsNew: true,
      pullsKnown: true,
      expiresAt: true,
      updatedAt: true,
    },
  });
  if (!sessao) {
    return Response.json(
      { erro: "codigo-invalido" },
      { status: 404, headers: SEM_CACHE },
    );
  }

  const { updatedAt, ...resposta } = sessao;
  const emAndamento =
    sessao.status === "RECEIVED" ||
    sessao.status === "FETCHING" ||
    sessao.status === "SAVING";

  if (emAndamento && Date.now() - updatedAt.getTime() > PARADA_APOS_MS) {
    // O filtro por status evita sobrescrever uma sessão que terminou nesse meio-tempo
    await prisma.gachaImportSession.updateMany({
      where: { codeHash, status: sessao.status },
      data: { status: "FAILED", errorCode: "erro-interno" },
    });
    return Response.json(
      { ...resposta, status: "FAILED", errorCode: "erro-interno" },
      { headers: SEM_CACHE },
    );
  }

  return Response.json(resposta, { headers: SEM_CACHE });
}
