import { FONTES, type Noticia } from "@/lib/noticias";
import { LogoDaFonte } from "./LogoDaFonte";

// Aparência de cada notícia nas listas (passada para o ListaComVerMais)
export const CLASSE_DO_CARTAO_DE_NOTICIA =
  "vidro rounded-[20px] border border-luz p-[18px]";

// Desenha os cartões no servidor. Usado em /noticias e na página de cada fonte
export function cartoesDeNoticias(
  noticias: Noticia[],
  {
    locale,
    rotuloNovaAba,
    rotuloLer,
  }: { locale: string; rotuloNovaAba: string; rotuloLer: string },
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
      <article className="flex flex-col">
        <div className="flex items-center gap-2.5">
          <LogoDaFonte
            icone={fontes[noticia.fonte].icone}
            classe="size-[30px] rounded-[9px]"
          />
          <strong className="min-w-0 truncate text-[13px]">
            {fontes[noticia.fonte].nome}
          </strong>
          <time
            dateTime={noticia.data}
            className="ml-auto shrink-0 text-xs text-texto-suave"
          >
            {formatarData.format(new Date(noticia.data))}
          </time>
        </div>
        <a
          href={noticia.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex flex-col gap-1.5"
        >
          <span className="font-display text-[19px] leading-snug break-words text-texto">
            {noticia.titulo}
          </span>
          {noticia.resumo && (
            <span className="text-sm break-words text-texto-suave">
              {noticia.resumo}
            </span>
          )}
          <span className="mt-1.5 flex items-center gap-1.5 text-xs text-primaria-clara">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
            {rotuloLer} {rotuloNovaAba}
          </span>
        </a>
      </article>
    ),
  }));
}
