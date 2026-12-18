import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  buscarBiblioteca,
  contarPorStatus,
  lerOrdem,
  lerStatus,
  somarMinutos,
  ORDEM_PADRAO,
  ORDENS,
  STATUS_DA_BIBLIOTECA,
  type Ordem,
} from "@/lib/biblioteca-lista";
import { urlCapa } from "@/lib/jogos";
import { obterSessao } from "@/lib/sessao";
import { BuscaNaBiblioteca } from "./BuscaNaBiblioteca";
import { classesDoBotao } from "./ui/Botao";
import { SeletorOrdem } from "./SeletorOrdem";
import { SeletorStatusDoCartao } from "./SeletorStatusDoCartao";

const classeFiltro =
  "flex h-[34px] items-center gap-1.5 rounded-full px-[15px] text-[13px] font-semibold whitespace-nowrap";
const classeTitulo =
  "font-display text-4xl leading-[1.05] tracking-tight md:text-[40px]";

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
function montarUrl(status?: string, ordem?: Ordem, busca?: string) {
  const parametros = new URLSearchParams();
  if (status) parametros.set("status", status);
  if (busca) parametros.set("q", busca);
  if (ordem && ordem !== ORDEM_PADRAO) parametros.set("ordem", ordem);

  const texto = parametros.toString();
  return texto ? `/biblioteca?${texto}` : "/biblioteca";
}

export async function ListaDaBiblioteca({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ordem?: string; q?: string }>;
}) {
  const t = await getTranslations("Biblioteca");
  const tJogo = await getTranslations("Jogo");
  const format = await getFormatter();
  const sessao = await obterSessao();

  if (!sessao) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className={classeTitulo}>{t("titulo")}</h1>
        <p className="text-sm text-texto-suave">
          {t("entrarParaVer")}{" "}
          <Link
            href="/entrar"
            className="font-semibold text-primaria-clara underline"
          >
            {t("entrar")}
          </Link>
        </p>
      </div>
    );
  }

  const { status: statusDaUrl, ordem: ordemDaUrl, q } = await searchParams;
  const status = lerStatus(statusDaUrl);
  const ordem = lerOrdem(ordemDaUrl);
  const busca = q?.trim().slice(0, 60) || undefined;
  const userId = sessao.user.id;

  const [entradas, contagem, minutos] = await Promise.all([
    buscarBiblioteca(userId, status, ordem, busca),
    contarPorStatus(userId),
    somarMinutos(userId),
  ]);
  const total = [...contagem.values()].reduce((soma, n) => soma + n, 0);

  if (total === 0) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className={classeTitulo}>{t("titulo")}</h1>
        <div className="vidro rounded-[20px] border border-luz p-5">
          <p className="text-sm text-texto-suave">{t("vazio")}</p>
          <Link
            href="/configuracoes?secao=conexoes"
            className={`${classesDoBotao({ variante: "primario" })} mt-3`}
          >
            {t("importarSteam")}
          </Link>
        </div>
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

  const zerados = contagem.get("COMPLETED") ?? 0;
  const horasTotais = Math.round(minutos / 60);
  const numeros = [
    { rotulo: t("statsTotal"), valor: format.number(total) },
    { rotulo: t("statsZerados"), valor: format.number(zerados) },
    { rotulo: t("statsHoras"), valor: `${format.number(horasTotais)} h` },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:justify-between">
        <h1 className={classeTitulo}>{t("titulo")}</h1>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <BuscaNaBiblioteca
            aurora
            rota="/biblioteca"
            inicial={busca ?? ""}
            status={status}
            ordem={ordem !== ORDEM_PADRAO ? ordem : undefined}
          />
          <SeletorOrdem
            compacto
            atual={ordem}
            padrao={ORDEM_PADRAO}
            status={status}
            mantidos={{ q: busca }}
            opcoes={opcoesDeOrdem}
          />
        </div>
      </div>

      <dl className="flex gap-3.5">
        {numeros.map((numero) => (
          <div
            key={numero.rotulo}
            className="vidro flex min-w-0 flex-1 flex-col-reverse rounded-[20px] border border-luz p-3.5"
          >
            <dt className="text-xs text-texto-suave">{numero.rotulo}</dt>
            <dd className="font-display text-2xl md:text-[26px]">{numero.valor}</dd>
          </div>
        ))}
      </dl>

      <nav aria-label={t("filtrar")} className="flex flex-wrap gap-2">
        <Link
          href={montarUrl(undefined, ordem, busca)}
          aria-current={!status ? "true" : undefined}
          className={`${classeFiltro} ${
            !status ? "bg-texto text-fundo" : "vidro border border-luz text-texto"
          }`}
        >
          {t("todos")}
          <span className="font-bold opacity-70">{total}</span>
        </Link>

        {filtros.map((valor) => (
          <Link
            key={valor}
            href={montarUrl(valor, ordem, busca)}
            aria-current={status === valor ? "true" : undefined}
            className={`${classeFiltro} ${
              status === valor
                ? "bg-texto text-fundo"
                : "vidro border border-luz text-texto"
            }`}
          >
            {tJogo(`status.${valor}`)}
            <span className="font-bold opacity-70">{contagem.get(valor) ?? 0}</span>
          </Link>
        ))}
      </nav>

      {entradas.length === 0 ? (
        <p className="text-sm text-texto-suave">
          {busca ? t("vazioBusca", { busca }) : t("vazioFiltro")}
        </p>
      ) : (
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
                  {/* O link cobre o cartão todo; o selo fica por cima dele */}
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

                  <div className="absolute top-2 right-2 z-10">
                    <SeletorStatusDoCartao
                      gameId={entrada.game.id}
                      status={entrada.status}
                      opcoes={opcoesDeStatus}
                      rotuloDoCampo={t("mudarStatus", {
                        jogo: entrada.game.title,
                      })}
                    />
                  </div>
                </div>

                <div className="flex justify-between px-0.5 text-xs text-texto-suave">
                  <span>{horas > 0 ? t("horas", { horas }) : ""}</span>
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
      )}
    </div>
  );
}
