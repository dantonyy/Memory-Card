import Image from "next/image";
import { Carregando } from "./Carregando";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buscarCapasDosJogosGacha } from "@/lib/gacha-capas";
import { buscarJogosGachaDaBiblioteca, SLUG_DO_JOGO } from "@/lib/gacha-jogos";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import {
  JOGOS_COM_PAINEL,
  JOGOS_DE_ESTATISTICAS,
  lerJogoDeEstatisticas,
  type JogoDeEstatisticas,
} from "@/lib/guias-estatisticas";
import { urlCapa } from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { AdicionarGuiasDeEstatisticas } from "./AdicionarGuiasDeEstatisticas";
import { ResumoGacha } from "./ResumoGacha";

export async function EstatisticasDoPerfil({
  params,
  jogoDaUrl,
}: {
  params: Promise<{ usuario: string }>;
  jogoDaUrl?: string;
}) {
  const { usuario } = await params;
  const [t, tGacha, sessao, capas] = await Promise.all([
    getTranslations("GuiasEstatisticas"),
    getTranslations("Gacha"),
    obterSessao(),
    buscarCapasDosJogosGacha(),
  ]);

  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true },
  });
  // Se a pessoa não existe, o cabeçalho já mostrou o 404.
  if (!dono) return null;

  const souEu = sessao?.user.id === dono.id;

  const [linhas, contas] = await Promise.all([
    prisma.perfilEstatistica.findMany({
      where: { userId: dono.id },
      orderBy: [{ posicao: "asc" }, { id: "asc" }],
      select: { jogo: true },
    }),
    prisma.gachaAccount.findMany({
      where: { userId: dono.id },
      select: { game: true, historyPublic: true },
    }),
  ]);

  const conectados = new Set<string>(contas.map((c) => c.game));
  // Jogos cujo histórico o dono tornou público
  const historicoPublico = new Set<string>(
    contas.filter((c) => c.historyPublic).map((c) => c.game),
  );

  // Jogos que estão na biblioteca (só o dono precisa, para o passo a passo do "+")
  const naBiblioteca = new Set<string>(
    souEu ? await buscarJogosGachaDaBiblioteca(dono.id) : [],
  );

  // Guias na ordem escolhida. Visitante só vê jogos com painel pronto e, no
  // caso do Genshin, só se o dono tornou o histórico público.
  const guias: JogoDeEstatisticas[] = [];
  for (const linha of linhas) {
    const jogo = lerJogoDeEstatisticas(linha.jogo);
    if (!jogo || !conectados.has(jogo) || guias.includes(jogo)) continue;
    if (!souEu) {
      if (!JOGOS_COM_PAINEL.includes(jogo)) continue;
      if ((jogo === "GENSHIN" || jogo === "HSR") && !historicoPublico.has(jogo)) {
        continue;
      }
    }
    guias.push(jogo);
  }

  if (guias.length === 0 && !souEu) {
    return <p className="text-sm text-texto-suave">{t("vazioVisitante")}</p>;
  }

  const ativo =
    guias.find((jogo) => jogo.toLowerCase() === jogoDaUrl) ?? guias[0] ?? null;

  // Lista da janela do "+": todos os jogos com Estatísticas, cada um com o seu
  // próximo passo (biblioteca, conta ou guia)
  const jogosDoModal = JOGOS_DE_ESTATISTICAS.map((jogo) => ({
    jogo,
    slug: SLUG_DO_JOGO[jogo],
    nome: NOME_DO_JOGO[jogo],
    ativo: linhas.some((linha) => linha.jogo === jogo),
    comPainel: JOGOS_COM_PAINEL.includes(jogo),
    naBiblioteca: naBiblioteca.has(jogo) || conectados.has(jogo),
    conectado: conectados.has(jogo),
  }));

  // Os jogos ficam numa faixa em cima: o perfil já tem a sua lateral
  return (
    <div className="flex flex-col gap-4">
      <nav
        aria-label={tGacha("titulo")}
        className="-mx-4 -my-3 flex gap-2 overflow-x-auto px-4 py-3 md:mx-0 md:my-0 md:flex-wrap md:overflow-visible md:p-0"
      >
        {guias.map((jogo) => {
          const ehAtivo = jogo === ativo;
          const capaId = capas[jogo];
          return (
            <Link
              key={jogo}
              href={`/u/${usuario}?aba=estatisticas&jogo=${jogo.toLowerCase()}`}
              scroll={false}
              aria-current={ehAtivo ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-3 rounded-2xl border p-2 pr-4 ${
                ehAtivo
                  ? "border-primaria-clara bg-primaria/20"
                  : "border-transparent bg-cartao shadow-suave"
              }`}
            >
              <span className="relative block aspect-[3/4] w-9 shrink-0 overflow-hidden rounded-lg bg-cartao-2 md:w-11">
                {capaId ? (
                  <Image
                    src={urlCapa(capaId)}
                    alt=""
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex size-full items-center justify-center font-display text-xs font-bold"
                  >
                    {NOME_DO_JOGO[jogo].slice(0, 2)}
                  </span>
                )}
              </span>
              <span className="text-sm font-semibold">
                {NOME_DO_JOGO[jogo]}
              </span>
            </Link>
          );
        })}

        {souEu && (
          <AdicionarGuiasDeEstatisticas key="adicionar" jogos={jogosDoModal} />
        )}
      </nav>

      <div className="min-w-0">
        {(ativo === "GENSHIN" || ativo === "HSR") && (
          <Suspense
            fallback={
              <Carregando />
            }
          >
            <ResumoGacha params={params} jogo={ativo} />
          </Suspense>
        )}

        {ativo !== null && ativo !== "GENSHIN" && ativo !== "HSR" && (
          <div className="flex flex-col gap-2 rounded-cartao bg-cartao p-4 shadow-suave md:p-6">
            <h3 className="font-display text-xl font-bold">
              {NOME_DO_JOGO[ativo]}
            </h3>
            <p className="text-sm font-semibold text-primaria-clara">
              {t("emBreve")}
            </p>
            <p className="text-sm text-texto-suave">{t("painelEmBreve")}</p>
          </div>
        )}

        {ativo === null && (
          <p className="text-sm text-texto-suave">{t("vazioDono")}</p>
        )}
      </div>
    </div>
  );
}
