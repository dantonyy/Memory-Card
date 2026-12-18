import { timingSafeEqual } from "node:crypto";
import {
  sincronizarCatalogoGenshin,
  sincronizarCatalogoHsr,
  sincronizarCatalogoWuwa,
  sincronizarCatalogoZzz,
} from "@/lib/sincronizar-catalogo-gacha";
import { sincronizarIconesDeTodos } from "@/lib/icones-de-jogos";
import { sincronizarBannersGenshin } from "@/lib/sincronizar-banners-genshin";
import { sincronizarBannersHsr } from "@/lib/sincronizar-banners-hsr";

// Roda todo dia pela Vercel (ver vercel.json). Faz o mesmo que os botões do /admin:
// traz os banners novos e, depois, os ícones dos itens que ainda não têm imagem
// e os ícones do fórum de todos os jogos que estão em alguma biblioteca.
export const maxDuration = 60;

// A Vercel manda "Authorization: Bearer <CRON_SECRET>" nas chamadas agendadas.
// Sem o segredo configurado, ninguém entra (o endereço é público).
function segredoConfere(recebido: string | null): boolean {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || !recebido) return false;
  const esperado = Buffer.from(`Bearer ${segredo}`);
  const dado = Buffer.from(recebido);
  return dado.length === esperado.length && timingSafeEqual(dado, esperado);
}

export async function GET(request: Request) {
  if (!segredoConfere(request.headers.get("authorization"))) {
    return new Response("Não autorizado", { status: 401 });
  }

  // Cada tarefa é independente: se uma falhar, as outras ainda rodam
  const tarefas: [string, () => Promise<unknown>][] = [
    ["bannersHsr", sincronizarBannersHsr],
    ["bannersGenshin", sincronizarBannersGenshin],
    ["catalogoHsr", sincronizarCatalogoHsr],
    ["catalogoGenshin", () => sincronizarCatalogoGenshin()],
    ["catalogoZzz", () => sincronizarCatalogoZzz()],
    ["catalogoWuwa", () => sincronizarCatalogoWuwa()],
    // Por último: copia para o fórum os ícones que os catálogos acabaram de trazer
    ["iconesDoForum", () => sincronizarIconesDeTodos(true)],
  ];

  const resultado: Record<string, unknown> = {};
  for (const [nome, executar] of tarefas) {
    try {
      resultado[nome] = await executar();
    } catch (erro) {
      console.error("Falha na atualização diária", nome, erro);
      resultado[nome] = "falhou";
    }
  }

  console.log("Atualização diária dos banners", JSON.stringify(resultado));
  return Response.json(resultado);
}
