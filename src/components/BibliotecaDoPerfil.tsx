import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  buscarBiblioteca,
  contarPorStatus,
  lerStatus,
  ORDENS,
  type Ordem,
  type StatusDaBiblioteca,
} from "@/lib/biblioteca-lista";
import { urlCapa } from "@/lib/jogos";
import { prisma } from "@/lib/prisma";
import { BuscaNaBiblioteca } from "./BuscaNaBiblioteca";
import { PontoDeStatus } from "./SeloDeStatus";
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
  "flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold";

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
  const [t, tJogo, tBiblioteca, format] = await Promise.all([
    getTranslations("PerfilPublico"),
    getTranslations("Jogo"),
    getTranslations("Biblioteca"),
    getFormatter(),
  ]);

  const dono = await prisma.user.findUnique({
    where: { username: usuario.toLowerCase() },
    select: { id: true },
  });
  // Se a pessoa não existe, o cabeçalho já mostrou o 404.
  if (!dono) return null;

  const contagem = await contarPorStatus(dono.id);
  const abas = ABAS.filter((valor) => (contagem.get(valor) ?? 0) > 0);

  if (abas.length === 0) {
    return (
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl font-bold">
          {t("bibliotecaTitulo")}
        </h2>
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
    marcado
      ? "bg-primaria text-sobre-primaria"
      : "bg-cartao text-texto shadow-suave";

  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display text-2xl font-bold">
        {t("bibliotecaTitulo")}
      </h2>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <BuscaNaBiblioteca rota={rota} inicial={busca} ordem={ordemNaUrl} />
        <SeletorOrdem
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

      <nav aria-label={t("abasDaBiblioteca")} className="flex flex-wrap gap-2">
        <Link
          href={hrefDoFiltro("todos")}
          scroll={false}
          aria-current={todos ? "true" : undefined}
          className={`${classeFiltro} ${classeDoEstado(todos)}`}
        >
          {tBiblioteca("todos")}
          <span className="opacity-70">{total}</span>
        </Link>
        {abas.map((valor) => (
          <Link
            key={valor}
            href={hrefDoFiltro(valor)}
            scroll={false}
            aria-current={valor === ativa ? "true" : undefined}
            className={`${classeFiltro} ${classeDoEstado(valor === ativa)}`}
          >
            <PontoDeStatus status={valor} />
            {tJogo(`status.${valor}`)}
            <span className="opacity-70">{contagem.get(valor) ?? 0}</span>
          </Link>
        ))}
      </nav>

      {entradas.length === 0 && (
        <p className="text-sm text-texto-suave">{t("buscaSemResultado")}</p>
      )}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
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
            <li
              key={entrada.id}
              className="relative aspect-[3/4] overflow-hidden rounded-cartao bg-cartao shadow-suave"
            >
              <Link
                href={`/jogos/${entrada.game.slug}`}
                className="absolute inset-0 block"
              >
                {entrada.game.coverImageId && (
                  <Image
                    src={urlCapa(entrada.game.coverImageId)}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 196px, 144px"
                    className="object-cover"
                  />
                )}

                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-tinta/85 to-transparent p-3 pt-10 text-white">
                  <span className="block font-display text-xl leading-none">
                    {entrada.game.title}
                  </span>
                  {(horas > 0 || nota !== null) && (
                    <span className="mt-1.5 flex items-center gap-3 text-xs font-semibold text-white/80">
                      {horas > 0 && (
                        <span>{tBiblioteca("horas", { horas })}</span>
                      )}
                      {nota !== null && (
                        <span aria-label={tJogo("notaDe", { nota })}>
                          <span aria-hidden="true" className="text-amarelo">
                            ★
                          </span>{" "}
                          {nota}
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
