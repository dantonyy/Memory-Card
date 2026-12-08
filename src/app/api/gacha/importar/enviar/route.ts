// O script do PowerShell envia o link do jogo junto com o código de uso único.
// Sem login: quem autentica aqui é o código. Responde 202 na hora e o download do
// histórico continua depois da resposta (after).

import { after } from "next/server";
import { executarImportacao, reivindicarSessao } from "@/lib/importacao-gacha";

const TAMANHO_MAXIMO_DO_CORPO = 16 * 1024;
const SEM_CACHE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const declarado = Number(request.headers.get("content-length") ?? "0");
  if (declarado > TAMANHO_MAXIMO_DO_CORPO) {
    return Response.json(
      { erro: "grande" },
      { status: 413, headers: SEM_CACHE },
    );
  }

  const texto = await request.text();
  if (texto.length > TAMANHO_MAXIMO_DO_CORPO) {
    return Response.json(
      { erro: "grande" },
      { status: 413, headers: SEM_CACHE },
    );
  }

  let corpo: unknown;
  try {
    corpo = JSON.parse(texto);
  } catch {
    return Response.json(
      { erro: "invalido" },
      { status: 400, headers: SEM_CACHE },
    );
  }
  const dados =
    typeof corpo === "object" && corpo !== null
      ? (corpo as Record<string, unknown>)
      : {};

  // Usa o código (uma vez só). Vencido, repetido ou inventado: mesma resposta.
  const sessao = await reivindicarSessao(dados.codigo);
  if (!sessao) {
    return Response.json(
      { erro: "codigo-invalido" },
      { status: 403, headers: SEM_CACHE },
    );
  }

  const link = dados.link;
  after(() => executarImportacao(sessao, link));

  return Response.json({ ok: true }, { status: 202, headers: SEM_CACHE });
}
