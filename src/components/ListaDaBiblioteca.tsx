import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  buscarBiblioteca,
  contarPorStatus,
  lerOrdem,
  lerStatus,
  ORDEM_PADRAO,
  ORDENS,
  STATUS_DA_BIBLIOTECA,
  type Ordem,
} from "@/lib/biblioteca-lista";
import { urlCapa } from "@/lib/jogos";
import { obterSessao } from "@/lib/sessao";
import { PontoDeStatus } from "./SeloDeStatus";
import { SeletorOrdem } from "./SeletorOrdem";
import { SeletorStatusDoCartao } from "./SeletorStatusDoCartao";

const classeFiltro =
  "flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold";

// Chave da mensagem de cada ordem
const CHAVES_DA_ORDEM = {
  "horas-desc": "horasDesc",
  "horas-asc": "horasAsc",
  az: "az",
  za: "za",
  recentes: "recentes",
  lancamento: "lancamento",
  nota: "nota",
} as const;

// Monta o endereço mantendo o filtro e a ordem escolhidos
function montarUrl(status?: string, ordem?: Ordem) {
  const parametros = new URLSearchParams();
  if (status) parametros.set("status", status);
  if (ordem && ordem !== ORDEM_PADRAO) parametros.set("ordem", ordem);

  const texto = parametros.toString();
  return texto ? `/biblioteca?${texto}` : "/biblioteca";
}

export async function ListaDaBiblioteca({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ordem?: string }>;
}) {
  const t = await getTranslations("Biblioteca");
  const tJogo = await getTranslations("Jogo");
  const format = await getFormatter();
  const sessao = await obterSessao();

  if (!sessao) {
    return (
      <p className="text-sm text-texto-suave">
        {t("entrarParaVer")}{" "}
        <Link
          href="/entrar"
          className="font-semibold text-primaria-clara underline"
        >
          {t("entrar")}
        </Link>
      </p>
    );
  }

  const { status: statusDaUrl, ordem: ordemDaUrl } = await searchParams;
  const status = lerStatus(statusDaUrl);
  const ordem = lerOrdem(ordemDaUrl);
  const userId = sessao.user.id;

  const [entradas, contagem] = await Promise.all([
    buscarBiblioteca(userId, status, ordem),
    contarPorStatus(userId),
  ]);
  const total = [...contagem.values()].reduce((soma, n) => soma + n, 0);

  if (total === 0) {
    return (
      <div className="rounded-cartao bg-cartao p-5 shadow-suave">
        <p className="text-sm text-texto-suave">{t("vazio")}</p>
        <Link
          href="/configuracoes?secao=conexoes"
          className="mt-3 inline-flex h-10 items-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
        >
          {t("importarSteam")}
        </Link>
      </div>
    );
  }

  // Só mostra os filtros que têm jogos (e o que está selecionado)
  const filtros = STATUS_DA_BIBLIOTECA.filter(
    (valor) => (contagem.get(valor) ?? 0) > 0 || valor === status,
  );

  const opcoesDeOrdem = ORDENS.map((valor) => ({
    valor,
    rotulo: t(`ordem.${CHAVES_DA_ORDEM[valor]}`),
  }));

  // Status que dá para escolher no selo de cada cartão
  const opcoesDeStatus = STATUS_DA_BIBLIOTECA.map((valor) => ({
    valor,
    rotulo: tJogo(`status.${valor}`),
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav aria-label={t("filtrar")} className="flex flex-wrap gap-2">
          <Link
            href={montarUrl(undefined, ordem)}
            aria-current={!status ? "true" : undefined}
            className={`${classeFiltro} ${
              !status
                ? "bg-primaria text-sobre-primaria"
                : "bg-cartao text-texto shadow-suave"
            }`}
          >
            {t("todos")}
            <span className="opacity-70">{total}</span>
          </Link>

          {filtros.map((valor) => (
            <Link
              key={valor}
              href={montarUrl(valor, ordem)}
              aria-current={status === valor ? "true" : undefined}
              className={`${classeFiltro} ${
                status === valor
                  ? "bg-primaria text-sobre-primaria"
                  : "bg-cartao text-texto shadow-suave"
              }`}
            >
              <PontoDeStatus status={valor} />
              {tJogo(`status.${valor}`)}
              <span className="opacity-70">{contagem.get(valor) ?? 0}</span>
            </Link>
          ))}
        </nav>

        <SeletorOrdem
          atual={ordem}
          padrao={ORDEM_PADRAO}
          status={status}
          opcoes={opcoesDeOrdem}
        />
      </div>

      {entradas.length === 0 ? (
        <p className="text-sm text-texto-suave">{t("vazioFiltro")}</p>
      ) : (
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
                {/* O link cobre o cartão todo; o selo fica ao lado dele, por cima */}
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
                        {horas > 0 && <span>{t("horas", { horas })}</span>}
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

                <div className="absolute top-3 left-3 z-10">
                  <SeletorStatusDoCartao
                    gameId={entrada.game.id}
                    status={entrada.status}
                    opcoes={opcoesDeStatus}
                    rotuloDoCampo={t("mudarStatus", {
                      jogo: entrada.game.title,
                    })}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
