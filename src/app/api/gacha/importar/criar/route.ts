// O site (pessoa logada) cria uma sessão de importação. A resposta traz o código
// de uso único, que aparece UMA vez (no banco fica só o hash).

import { criarSessaoDeImportacao } from "@/lib/importacao-gacha";
import { obterSessao } from "@/lib/sessao";

const SEM_CACHE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  // Só aceita pedidos vindos do próprio site
  const origem = request.headers.get("origin");
  if (origem) {
    let host: string | null = null;
    try {
      host = new URL(origem).host;
    } catch {}
    if (host !== request.headers.get("host")) {
      return Response.json(
        { erro: "origem" },
        { status: 403, headers: SEM_CACHE },
      );
    }
  }

  const sessao = await obterSessao();
  if (!sessao) {
    return Response.json(
      { erro: "login" },
      { status: 401, headers: SEM_CACHE },
    );
  }

  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    corpo = null;
  }
  const accountId =
    typeof corpo === "object" && corpo !== null
      ? (corpo as Record<string, unknown>).accountId
      : null;
  if (typeof accountId !== "number" || !Number.isInteger(accountId)) {
    return Response.json(
      { erro: "invalido" },
      { status: 400, headers: SEM_CACHE },
    );
  }

  const resultado = await criarSessaoDeImportacao(sessao.user.id, accountId);
  if (!resultado.ok) {
    return Response.json(
      { erro: resultado.erro },
      { status: resultado.erro === "limite" ? 429 : 400, headers: SEM_CACHE },
    );
  }

  return Response.json(
    {
      sessaoId: resultado.sessaoId,
      codigo: resultado.codigo,
      expiraEm: resultado.expiraEm.toISOString(),
    },
    { headers: SEM_CACHE },
  );
}
