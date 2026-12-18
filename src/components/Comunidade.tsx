import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehModerador } from "@/lib/admin";
import { buscarPostagens } from "@/lib/buscar-postagens";
import {
  buscarJogosEmDiscussao,
  buscarJogosQueEstouJogando,
} from "@/lib/jogos-da-comunidade";
import { prisma } from "@/lib/prisma";
import { rotulosDoFiltro } from "@/lib/rotulos-do-filtro";
import { obterSessao } from "@/lib/sessao";
import { FiltroPorTag } from "./FiltroPorTag";
import { itensDasPostagens } from "./itensDasPostagens";
import { LateralDaComunidade } from "./LateralDaComunidade";
import { NovaPostagem } from "./NovaPostagem";

export async function Comunidade({
  searchParams,
}: {
  searchParams: Promise<{ jogo?: string }>;
}) {
  const [t, sessao, { jogo: slug }] = await Promise.all([
    getTranslations("Comunidade"),
    obterSessao(),
    searchParams,
  ]);
  const meuId = sessao?.user.id ?? null;

  // ?jogo=slug filtra por um jogo. Slug que não existe é ignorado.
  const jogo =
    typeof slug === "string"
      ? await prisma.game.findUnique({
          where: { slug },
          select: { id: true, title: true, slug: true },
        })
      : null;

  const [postagens, moderador, emDiscussao, jogando] = await Promise.all([
    buscarPostagens(meuId, jogo ? { gameId: jogo.id } : {}, 100),
    ehModerador(),
    buscarJogosEmDiscussao(meuId),
    meuId ? buscarJogosQueEstouJogando(meuId) : [],
  ]);
  const itens = await itensDasPostagens(postagens, { meuId, moderador });
  const rotulos = await rotulosDoFiltro();

  // Celular: capas em cima e publicações embaixo. Computador: capas à direita.
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_380px]">
      <aside className="flex min-w-0 flex-col gap-4 lg:order-last">
        {sessao && (
          <Link
            href="/pessoas"
            className="vidro flex min-h-12 items-center justify-between gap-3 rounded-[20px] border border-luz px-4 text-sm font-bold hover:border-primaria-clara"
          >
            {t("encontrarPessoas")}
            <span aria-hidden="true" className="text-primaria-clara">
              →
            </span>
          </Link>
        )}
        <LateralDaComunidade
          escolhido={jogo?.slug ?? null}
          grupos={[
            { titulo: t("emDiscussao"), jogos: emDiscussao },
            { titulo: t("voceEstaJogando"), jogos: jogando },
          ]}
        />
      </aside>

      <div className="flex min-w-0 flex-col gap-4">
        {jogo && (
          <div className="vidro flex flex-wrap items-center gap-x-4 rounded-[20px] border border-primaria px-4 py-2 text-sm">
            <p className="mr-auto">
              {t("falandoSobre")}{" "}
              <Link
                href={`/jogos/${jogo.slug}`}
                className="font-bold text-primaria-clara"
              >
                {jogo.title}
              </Link>
            </p>
            <Link
              href="/comunidade"
              className="flex min-h-11 items-center font-semibold underline"
            >
              {t("tirarFiltro")}
            </Link>
          </div>
        )}

        {sessao ? (
          // Com um jogo escolhido, a publicação já vai com a tag dele
          <div id="nova-publicacao" className="scroll-mt-6">
            <NovaPostagem key={jogo?.id ?? "geral"} jogoFixo={jogo?.id} />
          </div>
        ) : (
          <p className="text-sm text-texto-suave">
            {t("entrarParaPublicar")}{" "}
            <Link
              href="/entrar"
              className="font-semibold text-primaria-clara underline"
            >
              {t("entrar")}
            </Link>
          </p>
        )}

        <FiltroPorTag
          itens={itens}
          rotulos={rotulos}
          vazio={t(jogo ? "vazioJogo" : "vazio")}
          rotuloVerMais={t("verMais")}
        />
      </div>
    </div>
  );
}
