import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ChaveDaConquista } from "@/lib/conquistas";
import {
  buscarEmAlta,
  buscarIndiesLancados,
  buscarMaisAvaliados,
  buscarMaisAvaliadosLancados,
  buscarMaisEsperadosLancados,
} from "@/lib/jogos";
import { AbasDeDescobrir } from "./AbasDeDescobrir";
import { CartaoJogo } from "./CartaoJogo";
import { Emblema } from "./Emblema";
import { classesDoBotao } from "./ui/Botao";

const RECURSOS: { chave: string; emblema: ChaveDaConquista }[] = [
  { chave: "biblioteca", emblema: "colecionador" },
  { chave: "conquistas", emblema: "platinador" },
  { chave: "gacha", emblema: "sortudo" },
];

// Se uma lista falhar (o IGDB fora do ar, por exemplo), só ela some
async function ou<T>(promessa: Promise<T[]>): Promise<T[]> {
  try {
    return await promessa;
  } catch {
    return [];
  }
}

const VITRINE = 12;

// Página inicial de quem ainda não entrou (canvas Aurora "Início para visitantes"):
// apresentação, o que o site faz e uma vitrine de jogos. `children` entra antes da chamada
// final (o Início coloca ali os lançamentos, a comunidade e os números do site).
export async function InicioVisitante({ children }: { children?: React.ReactNode }) {
  const t = await getTranslations("Visitante");
  const tInicio = await getTranslations("Inicio");
  const tBeta = await getTranslations("Beta");

  const [emAlta, esperados, avaliados, indies] = await Promise.all([
    ou(buscarEmAlta(VITRINE)),
    ou(buscarMaisEsperadosLancados(VITRINE)),
    ou(buscarMaisAvaliadosLancados(VITRINE)),
    ou(buscarIndiesLancados(VITRINE)),
  ]);
  // Se o IGDB não responder, a primeira aba usa os mais bem avaliados do nosso banco
  const todos = emAlta.length > 0 ? emAlta : await ou(buscarMaisAvaliados(VITRINE));

  const listas = [
    { chave: "todos", rotulo: t("todos"), jogos: todos },
    { chave: "esperados", rotulo: tInicio("abaEsperados"), jogos: esperados },
    { chave: "avaliados", rotulo: tInicio("abaAvaliados"), jogos: avaliados },
    { chave: "indie", rotulo: tInicio("abaIndie"), jogos: indies },
  ].filter((lista) => lista.jogos.length > 0);

  const abas = listas.map((lista) => ({
    chave: lista.chave,
    rotulo: lista.rotulo,
    cartoes: lista.jogos.map((jogo) => ({
      id: jogo.id,
      conteudo: <CartaoJogo jogo={jogo} />,
    })),
  }));

  const numerosDoExemplo = [
    { valor: "120", rotulo: t("exemploJogos") },
    { valor: "34", rotulo: t("exemploZerados") },
    { valor: "900 h", rotulo: t("exemploHoras") },
  ];

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <section className="grid items-center gap-8 md:py-4 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-12">
        <div className="flex flex-col items-start gap-5">
          <span className="rotulo text-texto-suave">{t("eyebrow")}</span>
          <h1 className="font-display text-5xl leading-none tracking-tight text-balance lg:text-[64px]">
            {t("titulo")}
          </h1>
          <p className="max-w-[520px] text-base leading-relaxed text-texto/85 md:text-lg">
            {t("chamada")}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/criar-conta" className={classesDoBotao({ variante: "primario" })}>
              {t("criarConta")}
            </Link>
            <Link href="/entrar" className={classesDoBotao({ variante: "secundario" })}>
              {t("entrar")}
            </Link>
          </div>
          <p className="max-w-xl text-xs text-texto-suave">{tBeta("aviso")}</p>
        </div>

        {/* Cartão ilustrativo: os dados são inventados e a legenda diz isso */}
        <figure className="vidro flex flex-col gap-4 rounded-[24px] border border-luz p-5">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-[50px] shrink-0 items-center justify-center rounded-[14px] border-2 border-white/75 bg-linear-to-br from-primaria to-acao font-display text-[21px] text-white shadow-[0_0_14px_rgba(183,156,255,.55)]"
            >
              D
            </span>
            <figcaption className="flex flex-col gap-0.5">
              <strong className="font-display text-lg">{t("exemploNome")}</strong>
              <span className="text-xs text-texto-suave">{t("exemploHandle")}</span>
            </figcaption>
          </div>
          <dl className="grid grid-cols-3 gap-2.5 text-center">
            {numerosDoExemplo.map((item) => (
              <div key={item.rotulo} className="flex flex-col-reverse rounded-[14px] bg-white/5 p-3">
                <dt className="text-[11px] text-texto-suave">{item.rotulo}</dt>
                <dd className="font-display text-[22px]">{item.valor}</dd>
              </div>
            ))}
          </dl>
          <span
            aria-hidden="true"
            className="block h-2 w-full overflow-hidden rounded-full bg-white/15"
          >
            <span className="block h-full w-[28%] rounded-full bg-linear-to-r from-primaria-clara to-white shadow-[0_0_10px_var(--primaria-clara)]" />
          </span>
        </figure>
      </section>

      <ul className="grid gap-3.5 md:grid-cols-3">
        {RECURSOS.map(({ chave, emblema }) => (
          <li
            key={chave}
            className="vidro flex gap-4 rounded-[20px] border border-luz p-5 md:flex-col md:gap-3"
          >
            <Emblema chave={emblema} nivel={1} niveis={1} pequeno />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="font-display text-[19px]">{t(`recursos.${chave}.titulo`)}</h2>
              <p className="text-sm leading-normal text-texto-suave">
                {t(`recursos.${chave}.texto`)}
              </p>
            </div>
          </li>
        ))}
      </ul>

      {abas.length > 0 && (
        <section aria-labelledby="visitante-em-alta" className="flex min-w-0 flex-col">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="visitante-em-alta" className="font-display text-[22px]">
              {t("emAlta")}
            </h2>
            <Link
              href="/jogos"
              className="shrink-0 text-[13px] font-semibold text-primaria-clara hover:underline"
            >
              {t("verCatalogo")}
            </Link>
          </div>
          <AbasDeDescobrir abas={abas} textoVazio={tInicio("lancamentosVazio")} />
        </section>
      )}

      {children}

      <section className="vidro flex flex-col items-center gap-3 rounded-[24px] border border-luz p-8 text-center">
        <h2 className="font-display text-[28px]">{t("finalTitulo")}</h2>
        <p className="max-w-md text-sm text-texto-suave">{t("finalTexto")}</p>
        <Link href="/criar-conta" className={classesDoBotao({ variante: "primario", className: "mt-1" })}>
          {t("criarConta")}
        </Link>
      </section>
    </div>
  );
}
