import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  buscarBiblioteca,
  contarPorStatus,
  lerStatus,
  ORDENS,
  STATUS_DA_BIBLIOTECA,
  type Ordem,
  type StatusDaBiblioteca,
} from "@/lib/biblioteca-lista";
import { urlCapa } from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { BuscaNaBiblioteca } from "./BuscaNaBiblioteca";
import { SeloDeStatus } from "./SeloDeStatus";
import { SeletorStatusDoCartao } from "./SeletorStatusDoCartao";
import { SeletorOrdem } from "./SeletorOrdem";

// Ordem das abas no perfil (a Biblioteca privada usa outra ordem)
const ABAS: readonly StatusDaBiblioteca[] = [
  "PLAYING",
  "COMPLETED",
  "WANT_TO_PLAY",
  "PAUSED",
  "DROPPED",
  "SHELVED",
];

// No perfil, o mais interessante primeiro é o que mudou por último
const ORDEM_DO_PERFIL: Ordem = "recentes";

// Chave da mensagem de cada ordem (as mesmas da Biblioteca)
const CHAVES_DA_ORDEM = {
  "horas-desc": "horasDesc",
  "horas-asc": "horasAsc",
  az: "az",
  za: "za",
  recentes: "recentes",
  lancamento: "lancamento",
  nota: "nota",
} as const;

const classeFiltro =
  "flex min-h-11 items-center gap-1.5 rounded-full px-[15px] text-[13px] font-semibold whitespace-nowrap md:min-h-[34px]";

export async function BibliotecaDoPerfil({
  params,
  searchParams,
}: {
  params: Promise<{ usuario: string }>;
  searchParams: Promise<{ status?: string; ordem?: string; q?: string }>;
}) {
  const { usuario } = await params;
  const {
    status: statusDaUrl,
    ordem: ordemDaUrl,
    q,
  } = await searchParams;
  const [t, tJogo, tBiblioteca, format, sessao] = await Promise.all([
    getTranslations("PerfilPublico"),
    getTranslations("Jogo"),
    getTranslations("Biblioteca"),
    getFormatter(),
    obterSessao(),
  ]);

  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true },
  });
  // Se a pessoa não existe, o cabeçalho já mostrou o 404.
  if (!dono) return null;

  // Na própria biblioteca, o selo de cada cartão troca o status
  const souEu = sessao?.user.id === dono.id;
  const opcoesDeStatus = STATUS_DA_BIBLIOTECA.map((valor) => ({
    valor,
    rotulo: tJogo(`status.${valor}`),
  }));

  const contagem = await contarPorStatus(dono.id);
  const abas = ABAS.filter((valor) => (contagem.get(valor) ?? 0) > 0);

  if (abas.length === 0) {
    return (
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl">{t("bibliotecaTitulo")}</h2>
        <p className="text-sm text-texto-suave">{t("bibliotecaVazia")}</p>
      </section>
    );
  }

  const busca = (typeof q === "string" ? q : "").trim().slice(0, 60);
  const ordem = ORDENS.find((valor) => valor === ordemDaUrl) ?? ORDEM_DO_PERFIL;
  const ordemNaUrl = ordem === ORDEM_DO_PERFIL ? undefined : ordem;

  // Uma busca sem filtro escolhido procura na biblioteca inteira
  const pedido = lerStatus(statusDaUrl);
  const todos = statusDaUrl === "todos" || (busca !== "" && !pedido);
  const ativa = todos
    ? undefined
    : pedido && abas.includes(pedido)
      ? pedido
      : abas[0];
  const entradas = await buscarBiblioteca(
    dono.id,
    ativa,
    ordem,
    busca || undefined,
  );
  const total = [...contagem.values()].reduce((soma, n) => soma + n, 0);
  const rota = `/u/${usuario}`;

  // Trocar de filtro mantém a busca e a ordem
  function hrefDoFiltro(status: string) {
    const parametros = new URLSearchParams({ aba: "biblioteca", status });
    if (busca) parametros.set("q", busca);
    if (ordemNaUrl) parametros.set("ordem", ordemNaUrl);
    return `${rota}?${parametros}`;
  }

  const classeDoEstado = (marcado: boolean) =>
    marcado ? "bg-texto text-fundo" : "vidro border border-luz text-texto";

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:justify-between">
        <h2 className="font-display text-xl">{t("bibliotecaTitulo")}</h2>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <BuscaNaBiblioteca
            visual
            rota={rota}
            inicial={busca}
            ordem={ordemNaUrl}
          />
          <SeletorOrdem
            compacto
            atual={ordem}
            padrao={ORDEM_DO_PERFIL}
            rota={rota}
            mantidos={{
              aba: "biblioteca",
              status: statusDaUrl,
              q: busca || undefined,
            }}
            opcoes={ORDENS.map((valor) => ({
              valor,
              rotulo: tBiblioteca(`ordem.${CHAVES_DA_ORDEM[valor]}`),
            }))}
          />
        </div>
      </div>

      <nav aria-label={t("abasDaBiblioteca")} className="flex flex-wrap gap-2">
        <Link
          href={hrefDoFiltro("todos")}
          scroll={false}
          aria-current={todos ? "true" : undefined}
          className={`${classeFiltro} ${classeDoEstado(todos)}`}
        >
          {tBiblioteca("todos")}
          <span className="font-bold opacity-70">{total}</span>
        </Link>
        {abas.map((valor) => (
          <Link
            key={valor}
            href={hrefDoFiltro(valor)}
            scroll={false}
            aria-current={valor === ativa ? "true" : undefined}
            className={`${classeFiltro} ${classeDoEstado(valor === ativa)}`}
          >
            {tJogo(`status.${valor}`)}
            <span className="font-bold opacity-70">{contagem.get(valor) ?? 0}</span>
          </Link>
        ))}
      </nav>

      {entradas.length === 0 && (
        <p className="text-sm text-texto-suave">{t("buscaSemResultado")}</p>
      )}

      <ul className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {entradas.map((entrada) => {
          const horas = Math.round((entrada.minutesPlayed / 60) * 10) / 10;
          // A nota é guardada de 0 a 100: cada estrela vale 20
          const nota =
            entrada.rating === null
              ? null
              : format.number(entrada.rating / 20, {
                  maximumFractionDigits: 1,
                });

          return (
            <li key={entrada.id} className="flex flex-col gap-2">
              <div className="relative h-[230px] overflow-hidden rounded-[18px] border border-luz bg-cartao-2">
                <Link
                  href={`/jogos/${entrada.game.slug}`}
                  className="group absolute inset-0 block"
                >
                  {entrada.game.coverImageId && (
                    <Image
                      src={urlCapa(entrada.game.coverImageId)}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 196px, 144px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  )}
                  <div className="absolute inset-0 bg-linear-to-t from-fundo/90 to-fundo/5 to-60%" />
                  <span className="absolute inset-x-3 bottom-[11px] font-display text-[15px] leading-[1.1] text-texto">
                    {entrada.game.title}
                  </span>
                </Link>
                <div
                  className={`absolute top-2 right-2 ${souEu ? "z-10" : "pointer-events-none"}`}
                >
                  {souEu ? (
                    <SeletorStatusDoCartao
                      gameId={entrada.game.id}
                      status={entrada.status}
                      opcoes={opcoesDeStatus}
                      rotuloDoCampo={tBiblioteca("mudarStatus", {
                        jogo: entrada.game.title,
                      })}
                    />
                  ) : (
                    <SeloDeStatus
                      status={entrada.status}
                      rotulo={tJogo(`status.${entrada.status}`)}
                    />
                  )}
                </div>
              </div>

              <div className="flex justify-between px-0.5 text-xs text-texto-suave">
                <span>{horas > 0 ? tBiblioteca("horas", { horas }) : ""}</span>
                {nota !== null && (
                  <span
                    aria-label={tJogo("notaDe", { nota })}
                    className="font-bold text-amarelo"
                  >
                    <span aria-hidden="true">★</span> {nota}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
