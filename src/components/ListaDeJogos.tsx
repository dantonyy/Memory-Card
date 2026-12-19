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
import { classesDoBotao } from "./ui/Botao";
import { FiltrosRecolhiveis } from "./FiltrosRecolhiveis";
import { SeletorFiltro } from "./SeletorFiltro";
import { SeletorOrdem } from "./SeletorOrdem";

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

  // Filtros ativos viram pílulas com ✕ (canvas Aurora): clicar tira só aquele filtro
  const sem = (parte: Partial<Filtros>) => montarUrl({ ...filtros, ...parte, pagina: 1 });
  const ativos: { chave: string; rotulo: string; href: string }[] = [];
  if (busca) {
    ativos.push({ chave: "busca", rotulo: t("buscaAtual", { busca }), href: sem({ busca: "" }) });
  }
  if (genero) {
    ativos.push({
      chave: "genero",
      rotulo: t(`generos.${genero}`),
      href: sem({ genero: undefined }),
    });
  }
  if (plataforma) {
    ativos.push({
      chave: "plataforma",
      rotulo: t(`plataformas.${plataforma}`),
      href: sem({ plataforma: undefined }),
    });
  }
  if (ano) {
    ativos.push({
      chave: "ano",
      rotulo: (DECADAS as readonly string[]).includes(ano)
        ? t(`decadas.${ano as (typeof DECADAS)[number]}`)
        : ano,
      href: sem({ ano: undefined }),
    });
  }
  if (notaMinima !== undefined) {
    ativos.push({
      chave: "nota",
      rotulo: `${t("nota")}: ${t("notaOuMais", { nota: notaMinima })}`,
      href: sem({ notaMinima: undefined }),
    });
  }
  if (duracao) {
    ativos.push({
      chave: "duracao",
      rotulo: t(`duracoes.${duracao}`),
      href: sem({ duracao: undefined }),
    });
  }

  // Filtros numa fileira em cima, os jogos embaixo (no celular os campos quebram em
  // colunas)
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* O título fica na página; aqui entra a contagem, colada nele */}
      <div className="-mt-[18px]">
        <p className="text-sm text-texto-suave">{t("resultados", { total })}</p>
        {mostraAvisoDeNota && (
          <p className="mt-1 text-xs text-texto-suave">
            {t("notaAviso", { minimo: AVALIACOES_MINIMAS })}
          </p>
        )}
        {duracao && <p className="mt-1 text-xs text-texto-suave">{t("duracaoAviso")}</p>}
      </div>

      <section aria-labelledby="filtros-titulo" className="flex flex-col gap-4">
        <h2 id="filtros-titulo" className="sr-only">
          {t("filtros")}
        </h2>

        <FiltrosRecolhiveis
          rotulo={t("filtros")}
          ativos={
            [genero, plataforma, ano, duracao].filter(Boolean).length +
            (notaMinima !== undefined ? 1 : 0) +
            (ordem !== ORDEM_PADRAO ? 1 : 0)
          }
        >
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
          <SeletorOrdem
            empilhado
            atual={ordem}
            padrao={ORDEM_PADRAO}
            rota="/jogos"
            mantidos={exceto("ordem")}
            rotulo={t("ordenar")}
            opcoes={opcoesDeOrdem}
          />
        </FiltrosRecolhiveis>

        {/* A busca é feita pela barra do topo; aqui só mostra o termo e os filtros atuais */}
        {ativos.length > 0 && (
          <ul className="flex flex-wrap items-center gap-2">
            {ativos.map((item) => (
              <li key={item.chave}>
                <Link
                  href={item.href}
                  aria-label={`${item.rotulo}: ${t("limparBusca")}`}
                  className="inline-flex h-9 max-w-full items-center gap-1.5 rounded-full bg-texto px-4 text-[13px] font-semibold text-fundo"
                >
                  <span className="truncate">{item.rotulo}</span>
                  <span aria-hidden="true">✕</span>
                </Link>
              </li>
            ))}
            {ativos.length > 1 && (
              <li>
                <Link
                  href={montarUrl({ busca: "", ordem, pagina: 1 })}
                  className="flex min-h-9 items-center px-2 text-[13px] font-semibold text-primaria-clara hover:underline"
                >
                  {t("limparFiltros")}
                </Link>
              </li>
            )}
          </ul>
        )}
      </section>

      {jogos.length === 0 ? (
        <div className="vidro rounded-cartao border border-luz p-5">
          <p className="text-sm text-texto-suave">
            {soBusca
              ? t("vazioBusca", { busca })
              : temFiltro
                ? t("vazioFiltro")
                : t("vazio")}
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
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
              className={classesDoBotao({ variante: "secundario" })}
            >
              {t("anterior")}
            </Link>
          ) : (
            <span className={classesDoBotao({ variante: "fantasma" })}>{t("anterior")}</span>
          )}

          <span className="text-sm font-semibold text-texto-suave">
            {t("pagina", { atual: pagina, total: totalPaginas })}
          </span>

          {pagina < totalPaginas ? (
            <Link
              href={montarUrl({ ...filtros, pagina: pagina + 1 })}
              className={classesDoBotao({ variante: "secundario" })}
            >
              {t("proxima")}
            </Link>
          ) : (
            <span className={classesDoBotao({ variante: "fantasma" })}>{t("proxima")}</span>
          )}
        </nav>
      )}
    </div>
  );
}
