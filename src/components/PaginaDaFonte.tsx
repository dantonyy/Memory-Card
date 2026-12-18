import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarNoticias, FONTES } from "@/lib/noticias";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { BotaoSeguirFonte } from "./BotaoSeguirFonte";
import {
  cartoesDeNoticias,
  CLASSE_DO_CARTAO_DE_NOTICIA,
} from "./cartoesDeNoticias";
import { ListaComVerMais } from "./ListaComVerMais";
import { LogoDaFonte } from "./LogoDaFonte";
import { classesDoBotao } from "./ui/Botao";

export async function PaginaDaFonte({ id }: { id: string }) {
  const fonte = FONTES.find((f) => f.id === id);
  if (!fonte) notFound();

  const [t, locale, todas] = await Promise.all([
    getTranslations("Noticias"),
    getLocale(),
    buscarNoticias(),
  ]);
  const sessao = await obterSessao();
  const seguida = sessao
    ? await prisma.sourceFollow.findUnique({
        where: {
          userId_sourceId: { userId: sessao.user.id, sourceId: fonte.id },
        },
      })
    : null;
  const itens = cartoesDeNoticias(
    todas.filter((noticia) => noticia.fonte === fonte.id),
    {
      locale,
      rotuloNovaAba: t("abreEmNovaAba"),
      rotuloLer: t("lerNoPortal"),
    },
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="vidro flex flex-wrap items-center gap-5 rounded-[26px] border border-luz p-5 md:gap-[22px] md:p-6">
        <LogoDaFonte
          icone={fonte.icone}
          classe="size-[72px] rounded-[18px]"
        />
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="font-display text-4xl leading-[1.05] md:text-[44px]">
            {fonte.nome}
          </h1>
          <p className="mt-1 text-sm text-[#C9C4E6]">
            {t(`descricoes.${fonte.id}`)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {/* Como em seguir pessoas: o botão só aparece para quem entrou */}
          {sessao && (
            <BotaoSeguirFonte
              key={fonte.id}
              fonteId={fonte.id}
              seguindo={seguida !== null}
            />
          )}
          <a
            href={fonte.site}
            target="_blank"
            rel="noopener noreferrer"
            className={classesDoBotao({ variante: "secundario" })}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
            </svg>
            {t("visitarSite")}
          </a>
        </div>
      </section>

      {itens.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-4">
          {/* A key recomeça a contagem do "Ver mais" ao trocar de fonte */}
          <ListaComVerMais
            key={fonte.id}
            itens={itens}
            rotuloVerMais={t("verMais")}
            classe="grid gap-3.5 md:grid-cols-2"
            classeDoItem={CLASSE_DO_CARTAO_DE_NOTICIA}
            porVez={12}
          />
        </div>
      ) : (
        <p className="vidro rounded-[20px] border border-luz p-4 text-sm text-texto-suave">
          {t("vazio")}
        </p>
      )}

      <section className="flex flex-col gap-3.5">
        <h2 className="font-display text-[22px]">{t("outrasFontes")}</h2>
        <div className="flex flex-wrap gap-2.5">
          {FONTES.filter((f) => f.id !== fonte.id).map((outra) => (
            <Link
              key={outra.id}
              href={`/noticias/${outra.id}`}
              className="vidro flex min-h-11 items-center gap-1.5 rounded-full border border-luz px-[15px] text-[13px] font-semibold text-texto md:min-h-[34px]"
            >
              <LogoDaFonte icone={outra.icone} classe="size-5 rounded-md" />
              {outra.nome}
            </Link>
          ))}
          <Link
            href="/noticias"
            className="flex min-h-11 items-center px-1 text-[13px] font-semibold text-primaria-clara hover:underline md:min-h-[34px]"
          >
            {t("verTodas")}
          </Link>
        </div>
      </section>
    </div>
  );
}
