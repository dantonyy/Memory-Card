import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarNoticias, FONTES, type Noticia } from "@/lib/noticias";
import { prisma } from "@/lib/prisma";
import { LogoDaFonte } from "./LogoDaFonte";

// Na aba "Tudo", para os portais não soterrarem a atividade das pessoas
const MAXIMO_POR_FONTE_POR_DIA = 3;
const DIAS_NO_FEED = 3;

// Recentes, marcando as que passam do limite (essas só aparecem na aba "Notícias")
function separar(noticias: Noticia[], agora: Date) {
  const desde = agora.getTime() - DIAS_NO_FEED * 24 * 60 * 60 * 1000;
  const dia = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  });
  const contagem = new Map<string, number>();

  // A lista chega da mais nova para a mais velha
  return noticias
    .filter((noticia) => new Date(noticia.data).getTime() >= desde)
    .map((noticia) => {
      const chave = `${noticia.fonte}:${dia.format(new Date(noticia.data))}`;
      const total = (contagem.get(chave) ?? 0) + 1;
      contagem.set(chave, total);
      return { noticia, soNaAba: total > MAXIMO_POR_FONTE_POR_DIA };
    });
}

// As notícias dos portais que a pessoa segue, prontas para entrar no feed
export async function itensDeNoticias(meuId: string | null, agora: Date) {
  if (!meuId) return [];

  const seguidas = await prisma.sourceFollow.findMany({
    where: { userId: meuId },
    select: { sourceId: true },
  });
  if (seguidas.length === 0) return [];

  const ids = new Set(seguidas.map((s) => s.sourceId));
  const [t, format, todas] = await Promise.all([
    getTranslations("Noticias"),
    getFormatter(),
    buscarNoticias(),
  ]);
  const fontes = Object.fromEntries(FONTES.map((f) => [f.id, f]));
  const noticias = separar(
    todas.filter((noticia) => ids.has(noticia.fonte)),
    agora,
  );

  return noticias.map(({ noticia, soNaAba }) => {
    const fonte = fontes[noticia.fonte];
    const data = new Date(noticia.data);

    return {
      chave: `noticia-${noticia.fonte}-${noticia.link}`,
      data,
      amigos: false,
      comunidade: false,
      avaliacao: false,
      noticia: true,
      soNaAba,
      conteudo: (
        <article className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            <LogoDaFonte icone={fonte.icone} classe="size-10 rounded-xl" />
            <div className="min-w-0 flex-1">
              <Link
                href={`/noticias/${fonte.id}`}
                className="block truncate text-sm font-bold text-texto hover:underline"
              >
                {fonte.nome}
              </Link>
              <p className="text-xs text-texto-suave">
                <time dateTime={noticia.data}>
                  {format.relativeTime(data, agora)}
                </time>
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-borda px-2.5 py-0.5 text-xs font-semibold text-texto-suave">
              {t("selo")}
            </span>
          </div>

          <a
            href={noticia.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col gap-1"
          >
            <span className="font-semibold break-words text-texto">
              {noticia.titulo}
            </span>
            {noticia.resumo && (
              <span className="text-sm break-words text-texto-suave">
                {noticia.resumo}
              </span>
            )}
            <span className="sr-only">{t("abreEmNovaAba")}</span>
          </a>
        </article>
      ),
    };
  });
}
