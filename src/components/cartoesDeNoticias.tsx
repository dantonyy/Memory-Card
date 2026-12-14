import { Link } from "@/i18n/navigation";
import { FONTES, type Noticia } from "@/lib/noticias";

// Desenha os cartões no servidor. Usado em /noticias e na página de cada fonte
export function cartoesDeNoticias(
  noticias: Noticia[],
  {
    locale,
    rotuloNovaAba,
    linkDaFonte,
  }: { locale: string; rotuloNovaAba: string; linkDaFonte: boolean },
) {
  const formatarData = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  const nomes = Object.fromEntries(FONTES.map((f) => [f.id, f.nome]));

  return noticias.map((noticia, indice) => ({
    id: indice,
    fonte: noticia.fonte,
    conteudo: (
      <div className="flex flex-col gap-1 p-1">
        <p className="text-xs text-texto-suave">
          {linkDaFonte ? (
            <Link
              href={`/noticias/${noticia.fonte}`}
              className="font-semibold text-primaria-clara hover:underline"
            >
              {nomes[noticia.fonte]}
            </Link>
          ) : (
            <span className="font-semibold text-primaria-clara">
              {nomes[noticia.fonte]}
            </span>
          )}
          {" · "}
          {formatarData.format(new Date(noticia.data))}
        </p>
        <a
          href={noticia.link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col gap-1"
        >
          <span className="font-semibold text-texto">{noticia.titulo}</span>
          {noticia.resumo && (
            <span className="text-sm text-texto-suave">{noticia.resumo}</span>
          )}
          <span className="sr-only">{rotuloNovaAba}</span>
        </a>
      </div>
    ),
  }));
}
