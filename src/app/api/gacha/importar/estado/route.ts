// O script consulta o andamento da importação. O código vai num cabeçalho
// (x-codigo), não na URL, porque URLs costumam ser registradas em logs.

import { codigoParecido, hashDoCodigo } from "@/lib/importacao-gacha";
import { prisma } from "@/lib/prisma";

const SEM_CACHE = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const codigo = request.headers.get("x-codigo");
  if (!codigoParecido(codigo)) {
    return Response.json(
      { erro: "codigo-invalido" },
      { status: 400, headers: SEM_CACHE },
    );
  }

  const sessao = await prisma.gachaImportSession.findUnique({
    where: { codeHash: hashDoCodigo(codigo) },
    select: {
      status: true,
      errorCode: true,
      currentBanner: true,
      pagesRead: true,
      pullsRead: true,
      pullsNew: true,
      pullsKnown: true,
      expiresAt: true,
    },
  });
  if (!sessao) {
    return Response.json(
      { erro: "codigo-invalido" },
      { status: 404, headers: SEM_CACHE },
    );
  }

  return Response.json(sessao, { headers: SEM_CACHE });
}
