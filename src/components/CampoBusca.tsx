"use client";

import Image from "next/image";
import {
  useEffect,
  useId,
  useState,
  useTransition,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { adicionarJogoAoCatalogo } from "@/lib/acoes-catalogo";
import { Link, useRouter } from "@/i18n/navigation";
import { IconePixel } from "./IconePixel";

type Destino = { href: string; rotulo: string; palavras: string };

type JogoEncontrado = {
  id: number;
  title: string;
  slug: string;
  coverImageId: string | null;
  ano: number | null;
};

type JogoExterno = {
  igdbId: number;
  title: string;
  coverImageId: string;
  ano: number | null;
};

type PessoaEncontrada = {
  id: string;
  name: string;
  username: string;
  arroba: string;
  image: string | null;
};

// Sem acento e em minúsculas: "Início" e "inicio" passam a ser iguais
function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

// Cada palavra digitada precisa ser o começo de alguma palavra do destino
function combina(destino: Destino, consultaNormalizada: string) {
  const palavras = normalizar(`${destino.rotulo} ${destino.palavras}`).split(
    /\s+/,
  );
  return consultaNormalizada
    .split(/\s+/)
    .every((digitada) => palavras.some((p) => p.startsWith(digitada)));
}

function urlDaCapa(coverImageId: string) {
  return `https://images.igdb.com/igdb/image/upload/t_cover_small/${coverImageId}.jpg`;
}

export function CampoBusca({ destinos }: { destinos: Destino[] }) {
  const t = useTranslations("Topo");
  const tBusca = useTranslations("BuscaGlobal");
  const router = useRouter();
  const idBase = useId();
  const idLista = `${idBase}-lista`;

  const [texto, setTexto] = useState("");
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const [adicionando, iniciarAdicao] = useTransition();
  const [idAdicionando, setIdAdicionando] = useState<number | null>(null);
  // Guarda de qual texto é o resultado, para não mostrar o de uma busca antiga
  const [resultado, setResultado] = useState<{
    consulta: string;
    jogos: JogoEncontrado[];
    pessoas: PessoaEncontrada[];
    externos: JogoExterno[];
  } | null>(null);

  const consulta = texto.trim();
  const buscaValida = consulta.length >= 2;

  // Consulta o servidor 250 ms depois da última tecla, cancelando a anterior
  useEffect(() => {
    if (!buscaValida) return undefined;

    const controle = new AbortController();
    const espera = setTimeout(async () => {
      try {
        const resposta = await fetch(
          `/api/busca?q=${encodeURIComponent(consulta)}`,
          { signal: controle.signal },
        );
        if (!resposta.ok) throw new Error("A busca falhou");
        const dados = (await resposta.json()) as {
          jogos: JogoEncontrado[];
          pessoas: PessoaEncontrada[];
          externos?: JogoExterno[];
        };
        setResultado({
          consulta,
          jogos: dados.jogos,
          pessoas: dados.pessoas,
          externos: dados.externos ?? [],
        });
      } catch {
        if (controle.signal.aborted) return;
        setResultado({ consulta, jogos: [], pessoas: [], externos: [] });
      }
    }, 250);

    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [consulta, buscaValida]);

  const resultadoAtual =
    buscaValida && resultado?.consulta === consulta ? resultado : null;
  const jogos = resultadoAtual?.jogos ?? [];
  const pessoas = resultadoAtual?.pessoas ?? [];
  const externos = resultadoAtual?.externos ?? [];
  const buscando = buscaValida && resultado?.consulta !== consulta;

  const consultaNormalizada = normalizar(consulta);
  const paginas = buscaValida
    ? destinos.filter((destino) => combina(destino, consultaNormalizada))
    : [];

  const enderecoDaListaCompleta = `/jogos?q=${encodeURIComponent(consulta)}`;

  const enderecoDasPessoas = `/pessoas?busca=${encodeURIComponent(consulta)}`;

  // Tudo o que dá para escolher com as setas, na ordem em que aparece
  const enderecos = [
    ...jogos.map((jogo) => `/jogos/${jogo.slug}`),
    ...pessoas.map((pessoa) => `/u/${pessoa.username}`),
    ...paginas.map((pagina) => pagina.href),
    enderecoDaListaCompleta,
    enderecoDasPessoas,
  ];
  const ativoValido = ativo < enderecos.length ? ativo : -1;

  const mostrarLista = aberto && buscaValida;

  function fechar() {
    setAberto(false);
    setAtivo(-1);
  }

  function irPara(endereco: string) {
    fechar();
    setTexto("");
    router.push(endereco);
  }

  // Traz o jogo do IGDB para o catálogo e abre a página dele
  function adicionar(jogo: JogoExterno) {
    setIdAdicionando(jogo.igdbId);
    iniciarAdicao(async () => {
      const resposta = await adicionarJogoAoCatalogo(jogo.igdbId);
      setIdAdicionando(null);
      if (resposta.ok) {
        irPara(`/jogos/${resposta.slug}`);
      } else {
        toast.error(tBusca("erroAdicionar"));
      }
    });
  }

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!consulta) return;
    // Sem item escolhido com as setas, o Enter abre a lista completa
    irPara(ativoValido >= 0 ? enderecos[ativoValido] : enderecoDaListaCompleta);
  }

  function aoTeclar(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === "Escape") {
      fechar();
      return;
    }
    if (!buscaValida) return;

    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      setAberto(true);
      setAtivo((atual) => (atual + 1) % enderecos.length);
    } else if (evento.key === "ArrowUp") {
      evento.preventDefault();
      setAberto(true);
      setAtivo((atual) => (atual <= 0 ? enderecos.length - 1 : atual - 1));
    }
  }

  // Fecha a lista quando o foco sai do campo e da própria lista
  function aoPerderFoco(evento: FocusEvent<HTMLFormElement>) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) fechar();
  }

  const classeDoItem = (indice: number) =>
    `flex items-center gap-3 rounded-2xl px-3 py-2 text-sm ${
      indice >= 0 && indice === ativoValido ? "bg-white/[.08]" : "hover:bg-white/[.08]"
    }`;

  const titulo =
    "px-3 pt-2 pb-1 text-xs font-bold tracking-wide text-texto-suave uppercase";

  return (
    <form
      role="search"
      onSubmit={aoEnviar}
      onBlur={aoPerderFoco}
      className="relative"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 z-10 -translate-y-1/2 text-texto-suave"
      >
        <IconePixel nome="busca" tamanho={22} />
      </span>
      <input
        type="search"
        name="q"
        value={texto}
        autoComplete="off"
        role="combobox"
        aria-expanded={mostrarLista}
        aria-controls={idLista}
        aria-autocomplete="list"
        aria-activedescendant={
          mostrarLista && ativoValido >= 0
            ? `${idBase}-${ativoValido}`
            : undefined
        }
        aria-label={t("busca")}
        placeholder={t("busca")}
        onChange={(evento) => {
          setTexto(evento.target.value);
          setAtivo(-1);
          setAberto(true);
        }}
        onFocus={() => setAberto(true)}
        onKeyDown={aoTeclar}
        className="h-12 w-full rounded-controle border border-luz bg-vidro pr-4 pl-12 text-[15px] font-medium text-texto backdrop-blur-xl outline-none placeholder:text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria-clara md:h-[46px]"
      />

      {mostrarLista && (
        <div
          id={idLista}
          role="listbox"
          aria-label={t("busca")}
          className="absolute top-full left-0 z-50 mt-2 max-h-[70vh] w-full overflow-y-auto rounded-2xl border border-luz bg-fundo/95 backdrop-blur-2xl p-2 shadow-suave md:w-[28rem]"
        >
          <div role="group" aria-label={tBusca("jogos")}>
            <p aria-hidden="true" className={titulo}>
              {tBusca("jogos")}
            </p>

            {jogos.length > 0 ? (
              jogos.map((jogo, indice) => (
                <Link
                  key={jogo.id}
                  id={`${idBase}-${indice}`}
                  role="option"
                  aria-selected={indice === ativoValido}
                  href={`/jogos/${jogo.slug}`}
                  onClick={() => {
                    fechar();
                    setTexto("");
                  }}
                  className={classeDoItem(indice)}
                >
                  {jogo.coverImageId ? (
                    <Image
                      src={urlDaCapa(jogo.coverImageId)}
                      alt=""
                      width={36}
                      height={48}
                      className="h-12 w-9 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <span className="h-12 w-9 shrink-0 rounded-md bg-cartao-2" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-texto">
                      {jogo.title}
                    </span>
                    {jogo.ano && (
                      <span className="block text-xs text-texto-suave">
                        {jogo.ano}
                      </span>
                    )}
                  </span>
                </Link>
              ))
            ) : (
              <p className="px-3 py-2 text-sm text-texto-suave">
                {buscando ? tBusca("buscando") : tBusca("nenhumJogo")}
              </p>
            )}
          </div>

          {externos.length > 0 && (
            <div role="group" aria-label={tBusca("naoCatalogados")}>
              <p aria-hidden="true" className={titulo}>
                {tBusca("naoCatalogados")}
              </p>
              {externos.map((jogo) => (
                <button
                  key={jogo.igdbId}
                  type="button"
                  disabled={adicionando}
                  onClick={() => adicionar(jogo)}
                  className={`${classeDoItem(-1)} w-full text-left disabled:opacity-60`}
                >
                  <Image
                    src={urlDaCapa(jogo.coverImageId)}
                    alt=""
                    width={36}
                    height={48}
                    className="h-12 w-9 shrink-0 rounded-md object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-texto">
                      {jogo.title}
                    </span>
                    <span className="block truncate text-xs text-texto-suave">
                      {jogo.ano ? `${jogo.ano} · ` : ""}
                      {idAdicionando === jogo.igdbId
                        ? tBusca("adicionando")
                        : tBusca("adicionar")}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {pessoas.length > 0 && (
            <div role="group" aria-label={tBusca("pessoas")}>
              <p aria-hidden="true" className={titulo}>
                {tBusca("pessoas")}
              </p>
              {pessoas.map((pessoa, posicao) => {
                const indice = jogos.length + posicao;
                return (
                  <Link
                    key={pessoa.id}
                    id={`${idBase}-${indice}`}
                    role="option"
                    aria-selected={indice === ativoValido}
                    href={`/u/${pessoa.username}`}
                    onClick={() => {
                      fechar();
                      setTexto("");
                    }}
                    className={classeDoItem(indice)}
                  >
                    {pessoa.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pessoa.image}
                        alt=""
                        className="h-9 w-9 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primaria font-display text-lg font-bold text-sobre-primaria"
                      >
                        {pessoa.name.trim().charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-texto">
                        {pessoa.name}
                      </span>
                      <span className="block truncate text-xs text-texto-suave">
                        @{pessoa.arroba}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}

          {paginas.length > 0 && (
            <div role="group" aria-label={tBusca("paginas")}>
              <p aria-hidden="true" className={titulo}>
                {tBusca("paginas")}
              </p>
              {paginas.map((pagina, posicao) => {
                const indice = jogos.length + pessoas.length + posicao;
                return (
                  <Link
                    key={`${pagina.href}-${pagina.rotulo}`}
                    id={`${idBase}-${indice}`}
                    role="option"
                    aria-selected={indice === ativoValido}
                    href={pagina.href}
                    onClick={() => {
                      fechar();
                      setTexto("");
                    }}
                    className={`${classeDoItem(indice)} font-semibold text-texto`}
                  >
                    {pagina.rotulo}
                  </Link>
                );
              })}
            </div>
          )}

          <Link
            id={`${idBase}-${enderecos.length - 2}`}
            role="option"
            aria-selected={enderecos.length - 2 === ativoValido}
            href={enderecoDaListaCompleta}
            onClick={() => {
              fechar();
              setTexto("");
            }}
            className={`${classeDoItem(enderecos.length - 2)} mt-1 font-bold text-primaria-clara`}
          >
            {tBusca("verTodos", { busca: consulta })}
          </Link>
          <Link
            id={`${idBase}-${enderecos.length - 1}`}
            role="option"
            aria-selected={enderecos.length - 1 === ativoValido}
            href={enderecoDasPessoas}
            onClick={() => {
              fechar();
              setTexto("");
            }}
            className={`${classeDoItem(enderecos.length - 1)} font-bold text-primaria-clara`}
          >
            {tBusca("verPessoas", { busca: consulta })}
          </Link>
        </div>
      )}
    </form>
  );
}
