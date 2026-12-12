import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  AVALIACOES_MINIMAS,
  buscarCatalogo,
  DECADAS,
  DURACOES,
  GENEROS,
  GRUPOS_DE_PLATAFORMAS,
  lerAno,
  lerBusca,
  lerDuracao,
  lerGenero,
  lerNotaMinima,
  lerOrdem,
  lerPagina,
  lerPlataforma,
  listarAnos,
  montarUrl,
  NOTAS_MINIMAS,
  ORDEM_PADRAO,
  ORDENS,
  PLATAFORMAS,
  type Filtros,
} from "@/lib/catalogo";
import { CartaoJogo } from "./CartaoJogo";
import { SeletorFiltro } from "./SeletorFiltro";
import { SeletorOrdem } from "./SeletorOrdem";

const classeBotao =
  "flex h-10 items-center rounded-full px-5 text-sm font-semibold";

export async function ListaDeJogos({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    pagina?: string;
    ordem?: string;
    genero?: string;
    plataforma?: string;
    ano?: string;
    nota?: string;
    duracao?: string;
  }>;
}) {
  const t = await getTranslations("Catalogo");
  const idioma = await getLocale();

  const parametros = await searchParams;
  const filtros: Filtros = {
    busca: lerBusca(parametros.q),
    ordem: lerOrdem(parametros.ordem),
    genero: lerGenero(parametros.genero),
    plataforma: lerPlataforma(parametros.plataforma),
    ano: lerAno(parametros.ano),
    notaMinima: lerNotaMinima(parametros.nota),
    duracao: lerDuracao(parametros.duracao),
    pagina: lerPagina(parametros.pagina),
  };
  const { busca, ordem, genero, plataforma, ano, notaMinima, duracao } =
    filtros;

  const { jogos, total, pagina, totalPaginas } = await buscarCatalogo(filtros);

  // Parâmetros atuais da URL. Cada seletor recebe "todos menos o próprio",
  // para trocar um filtro sem perder os outros.
  const atuais = {
    q: busca || undefined,
    genero,
    plataforma,
    ano,
    nota: notaMinima !== undefined ? String(notaMinima) : undefined,
    duracao,
    ordem: ordem !== ORDEM_PADRAO ? ordem : undefined,
  };
  function exceto(
    nome: keyof typeof atuais,
  ): Record<string, string | undefined> {
    return { ...atuais, [nome]: undefined };
  }

  const opcoesDeOrdem = ORDENS.map((valor) => ({
    valor,
    rotulo: t(`ordem.${valor}`),
  }));

  // Gêneros em ordem alfabética no idioma de quem está vendo
  const opcoesDeGenero = GENEROS.map((item) => ({
    valor: item.chave,
    rotulo: t(`generos.${item.chave}`),
  })).sort((a, b) => a.rotulo.localeCompare(b.rotulo, idioma));

  // Plataformas separadas por grupo, na ordem em que estão no código
  const gruposDePlataforma = GRUPOS_DE_PLATAFORMAS.map((grupo) => ({
    rotulo: t(`grupos.${grupo}`),
    opcoes: PLATAFORMAS.filter((item) => item.grupo === grupo).map((item) => ({
      valor: item.chave,
      rotulo: t(`plataformas.${item.chave}`),
    })),
  }));

  // Ano: primeiro as décadas, depois cada ano
  const gruposDeAno = [
    {
      rotulo: t("gruposAno.decada"),
      opcoes: DECADAS.map((valor) => ({
        valor,
        rotulo: t(`decadas.${valor}`),
      })),
    },
    {
      rotulo: t("gruposAno.ano"),
      opcoes: listarAnos().map((valor) => ({ valor, rotulo: valor })),
    },
  ];

  const opcoesDeNota = NOTAS_MINIMAS.map((nota) => ({
    valor: String(nota),
    rotulo: t("notaOuMais", { nota }),
  }));

  const opcoesDeDuracao = DURACOES.map((valor) => ({
    valor,
    rotulo: t(`duracoes.${valor}`),
  }));

  const temFiltro = Boolean(
    busca || genero || plataforma || ano || notaMinima !== undefined || duracao,
  );
  const soBusca =
    Boolean(busca) &&
    [genero, plataforma, ano, notaMinima, duracao].every(
      (valor) => valor === undefined,
    );
  const mostraAvisoDeNota = ordem === "nota" || notaMinima !== undefined;

  // Computador: filtros na lateral esquerda, jogos à direita.
  // Celular: filtros em duas colunas, em cima dos jogos.
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
      <section
        aria-labelledby="filtros-titulo"
        className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 md:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="filtros-titulo" className="font-display text-lg font-bold">
            {t("filtros")}
          </h2>
          {temFiltro && (
            <Link
              href={montarUrl({ busca: "", ordem, pagina: 1 })}
              className="flex min-h-11 items-center text-sm font-semibold text-primaria-clara underline"
            >
              {t("limparFiltros")}
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <SeletorFiltro
            empilhado
            nome="genero"
            atual={genero}
            rotulo={t("genero")}
            todos={t("todosGeneros")}
            opcoes={opcoesDeGenero}
            rota="/jogos"
            mantidos={exceto("genero")}
          />
          <SeletorFiltro
            empilhado
            nome="plataforma"
            atual={plataforma}
            rotulo={t("plataforma")}
            todos={t("todasPlataformas")}
            grupos={gruposDePlataforma}
            rota="/jogos"
            mantidos={exceto("plataforma")}
          />
          <SeletorFiltro
            empilhado
            nome="ano"
            atual={ano}
            rotulo={t("ano")}
            todos={t("todosAnos")}
            grupos={gruposDeAno}
            rota="/jogos"
            mantidos={exceto("ano")}
          />
          <SeletorFiltro
            empilhado
            nome="nota"
            atual={notaMinima !== undefined ? String(notaMinima) : undefined}
            rotulo={t("nota")}
            todos={t("todasNotas")}
            opcoes={opcoesDeNota}
            rota="/jogos"
            mantidos={exceto("nota")}
          />
          <SeletorFiltro
            empilhado
            nome="duracao"
            atual={duracao}
            rotulo={t("duracao")}
            todos={t("qualquerDuracao")}
            opcoes={opcoesDeDuracao}
            rota="/jogos"
            mantidos={exceto("duracao")}
          />
        </div>
      </section>

      <div className="flex min-w-0 flex-col gap-5">
      {/* A busca é feita pela barra do topo; aqui só mostra o termo atual */}
      {busca && (
        <div className="flex">
          <Link
            href={montarUrl({ ...filtros, busca: "", pagina: 1 })}
            aria-label={t("limparBusca")}
            title={t("limparBusca")}
            className="flex min-h-11 max-w-full items-center gap-2 rounded-full bg-cartao px-4 text-sm font-semibold text-texto shadow-suave"
          >
            <span className="truncate">{t("buscaAtual", { busca })}</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              className="shrink-0 text-texto-suave"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm text-texto-suave">
            {t("resultados", { total })}
          </p>
          {mostraAvisoDeNota && (
            <p className="mt-1 text-xs text-texto-suave">
              {t("notaAviso", { minimo: AVALIACOES_MINIMAS })}
            </p>
          )}
          {duracao && (
            <p className="mt-1 text-xs text-texto-suave">{t("duracaoAviso")}</p>
          )}
        </div>

        <SeletorOrdem
          atual={ordem}
          padrao={ORDEM_PADRAO}
          rota="/jogos"
          mantidos={exceto("ordem")}
          rotulo={t("ordenar")}
          opcoes={opcoesDeOrdem}
        />
      </div>

      {jogos.length === 0 ? (
        <div className="rounded-cartao bg-cartao p-5">
          <p className="text-sm text-texto-suave">
            {soBusca
              ? t("vazioBusca", { busca })
              : temFiltro
                ? t("vazioFiltro")
                : t("vazio")}
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {jogos.map((jogo) => (
            <li key={jogo.id}>
              <CartaoJogo jogo={jogo} />
            </li>
          ))}
        </ul>
      )}

      {totalPaginas > 1 && (
        <nav
          aria-label={t("paginacao")}
          className="flex items-center justify-between gap-3"
        >
          {pagina > 1 ? (
            <Link
              href={montarUrl({ ...filtros, pagina: pagina - 1 })}
              className={`${classeBotao} bg-cartao text-texto shadow-suave`}
            >
              {t("anterior")}
            </Link>
          ) : (
            <span
              className={`${classeBotao} bg-cartao text-texto-suave opacity-50`}
            >
              {t("anterior")}
            </span>
          )}

          <span className="text-sm font-semibold text-texto-suave">
            {t("pagina", { atual: pagina, total: totalPaginas })}
          </span>

          {pagina < totalPaginas ? (
            <Link
              href={montarUrl({ ...filtros, pagina: pagina + 1 })}
              className={`${classeBotao} bg-primaria text-sobre-primaria`}
            >
              {t("proxima")}
            </Link>
          ) : (
            <span
              className={`${classeBotao} bg-cartao text-texto-suave opacity-50`}
            >
              {t("proxima")}
            </span>
          )}
        </nav>
      )}
      </div>
    </div>
  );
}
