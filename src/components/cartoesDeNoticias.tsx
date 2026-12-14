import { Link } from "@/i18n/navigation";
import { FONTES, type Noticia } from "@/lib/noticias";
import { LogoDaFonte } from "./LogoDaFonte";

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
  const fontes = Object.fromEntries(FONTES.map((f) => [f.id, f]));

  return noticias.map((noticia, indice) => ({
    id: indice,
    fonte: noticia.fonte,
    conteudo: (
      <div className="flex flex-col gap-1 p-1">
        <p className="flex items-center gap-1.5 text-xs text-texto-suave">
          <LogoDaFonte icone={fontes[noticia.fonte].icone} />
          {linkDaFonte ? (
            <Link
              href={`/noticias/${noticia.fonte}`}
              className="font-semibold text-primaria-clara hover:underline"
            >
              {fontes[noticia.fonte].nome}
            </Link>
          ) : (
            <span className="font-semibold text-primaria-clara">
              {fontes[noticia.fonte].nome}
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
