import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarContinuarJogando } from "@/lib/biblioteca";
import { urlCapa } from "@/lib/jogos";
import { obterSessao } from "@/lib/sessao";
import { BarraProgresso } from "./BarraProgresso";
import { RolagemHorizontal } from "./RolagemHorizontal";

export async function ContinuarJogando() {
  const t = await getTranslations("Inicio");
  const sessao = await obterSessao();
  const jogos = sessao ? await buscarContinuarJogando(sessao.user.id, 5) : [];

  return (
    <section aria-labelledby="continuar-titulo">
      <div className="flex items-baseline justify-between">
        <h2 id="continuar-titulo" className="font-display text-lg font-bold">
          {t("continuarJogando")}
        </h2>
        {jogos.length > 0 && (
          <Link href="/biblioteca" className="text-sm font-bold text-primaria-clara">
            {t("verTudo")}
          </Link>
        )}
      </div>

      {jogos.length > 0 ? (
        // No celular rola para o lado; no computador vira uma grade de 5 capas
        <RolagemHorizontal className="-mx-4 mt-3 flex snap-x [@media(pointer:fine)]:snap-none gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-5 md:gap-4 md:overflow-visible md:px-0">
          {jogos.map((jogo) => (
            <li key={jogo.id} className="w-32 shrink-0 snap-start md:w-auto">
              <Link href={`/jogos/${jogo.slug}`} className="block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-cartao-2">
                  {jogo.coverImageId && (
                    <Image
                      src={urlCapa(jogo.coverImageId)}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 170px, 128px"
                      className="object-cover"
                    />
                  )}
                </div>
                <p className="mt-2 truncate text-sm font-bold">{jogo.title}</p>
                {jogo.progresso != null && (
                  <div className="py-1">
                    <BarraProgresso
                      valor={jogo.progresso}
                      rotulo={t("progresso")}
                    />
                  </div>
                )}
                <p className="text-xs text-texto-suave">
                  {t("horasJogadas", { horas: jogo.horas })}
                </p>
              </Link>
            </li>
          ))}
        </RolagemHorizontal>
      ) : (
        <div className="mt-3 rounded-cartao bg-cartao p-5">
          <p className="text-sm text-texto-suave">
            {sessao ? t("continuarVazio") : t("continuarEntrar")}
          </p>
          <Link
            href={sessao ? "/jogos" : "/entrar"}
            className="mt-3 inline-flex h-10 items-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
          >
            {sessao ? t("explorarJogos") : t("entrar")}
          </Link>
        </div>
      )}
    </section>
  );
}
