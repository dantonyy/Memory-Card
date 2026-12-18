import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarContinuarJogando } from "@/lib/biblioteca";
import { urlCapa } from "@/lib/jogos";
import { obterSessao } from "@/lib/sessao";

// Faixa "Continuar jogando" do Início (canvas Aurora): até 4 cartões com a arte do
// jogo, canto quebrado, horas e uma barra de progresso. Sem nada sendo jogado (ou sem
// login), não mostra nada: o espaço fica para o resto da página.
export async function ContinuarJogando() {
  const sessao = await obterSessao();
  if (!sessao) return null;

  const jogos = await buscarContinuarJogando(sessao.user.id, 4);
  if (jogos.length === 0) return null;

  const t = await getTranslations("Inicio");
  const formato = await getFormatter();

  return (
    <section aria-labelledby="continuar-titulo" className="flex flex-col gap-3.5">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="continuar-titulo" className="font-display text-[22px]">
            {t("jogandoTitulo")}
          </h2>
          <p className="mt-0.5 text-sm text-texto-suave">{t("jogandoSubtitulo")}</p>
        </div>
        <Link
          href="/biblioteca"
          className="shrink-0 text-sm font-semibold text-primaria-clara hover:underline"
        >
          {t("verTudo")}
        </Link>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {jogos.map((jogo) => (
          <li key={jogo.id} className="min-w-0">
            <Link
              href={`/jogos/${jogo.slug}`}
              style={{ "--canto": "24px" } as React.CSSProperties}
              className="group relative block h-[158px] overflow-hidden rounded-[22px] border border-luz bg-[linear-gradient(135deg,var(--primaria),var(--cartao))] canto-quebrado focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria-clara"
            >
              {jogo.coverImageId && (
                <Image
                  src={urlCapa(jogo.coverImageId)}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              )}
              {/* Escurece embaixo para o texto ficar legível sobre qualquer arte */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-linear-to-t from-[#0a0916]/90 to-[#0a0916]/5 to-65%"
              />

              <div className="absolute inset-x-4 bottom-3.5 flex flex-col gap-1.5 text-[#f4f1ff]">
                <span className="truncate font-display text-[19px] leading-tight">
                  {jogo.title}
                </span>
                <span className="text-xs text-[#c9c4e6]">
                  {t("continuarCartao", {
                    horas: formato.number(jogo.horas, { maximumFractionDigits: 1 }),
                  })}
                </span>
                {jogo.progresso != null && (
                  <span
                    role="progressbar"
                    aria-label={t("progresso")}
                    aria-valuenow={jogo.progresso}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="block h-[5px] overflow-hidden rounded-full bg-white/20"
                  >
                    <span
                      className="block h-full rounded-full bg-linear-to-r from-[#b79cff] to-white shadow-[0_0_10px_#b79cff]"
                      style={{ width: `${jogo.progresso}%` }}
                    />
                  </span>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
