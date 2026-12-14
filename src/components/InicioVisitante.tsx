import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ChaveDaConquista } from "@/lib/conquistas";
import { buscarEmAlta, buscarMaisAvaliados, urlCapa } from "@/lib/jogos";
import { Emblema } from "./Emblema";

const RECURSOS: { chave: string; emblema: ChaveDaConquista }[] = [
  { chave: "biblioteca", emblema: "colecionador" },
  { chave: "conquistas", emblema: "platinador" },
  { chave: "gacha", emblema: "sortudo" },
];

const EMBLEMAS_DO_EXEMPLO: ChaveDaConquista[] = [
  "colecionador",
  "maratonista",
  "devoto",
  "explorador",
];

const botaoPrincipal =
  "flex min-h-11 items-center rounded-full bg-primaria px-6 text-sm font-bold text-sobre-primaria";

// Página inicial de quem ainda não entrou: o que é o site e como começar
export async function InicioVisitante() {
  const t = await getTranslations("Visitante");
  const tBeta = await getTranslations("Beta");
  // Se o IGDB não responder, a vitrine usa os mais bem avaliados do nosso banco
  const emAlta = await buscarEmAlta(6).catch(() => []);
  const jogos = emAlta.length > 0 ? emAlta : await buscarMaisAvaliados(6);

  const numerosDoExemplo = [
    { valor: "120", rotulo: t("exemploJogos"), cor: "text-texto" },
    { valor: "34", rotulo: t("exemploZerados"), cor: "text-nota" },
    { valor: "900 h", rotulo: t("exemploHoras"), cor: "text-primaria" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <section className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_340px] md:py-6">
        <div className="flex flex-col items-start gap-4">
          <h1 className="font-display text-4xl leading-tight font-bold md:text-5xl">
            {t("titulo")}
          </h1>
          <p className="max-w-xl text-texto-suave md:text-lg">{t("chamada")}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/criar-conta" className={botaoPrincipal}>
              {t("criarConta")}
            </Link>
            <Link
              href="/entrar"
              className="flex min-h-11 items-center rounded-full border border-borda px-6 text-sm font-bold"
            >
              {t("entrar")}
            </Link>
          </div>
          <p className="max-w-xl text-sm text-texto-suave">{tBeta("aviso")}</p>
        </div>

        {/* Cartão ilustrativo: os dados são inventados e a legenda diz isso */}
        <figure className="flex flex-col items-center gap-3 rounded-cartao bg-cartao p-5 shadow-suave">
          <span aria-hidden="true" className="size-16 rounded-2xl bg-destaque" />
          <figcaption className="font-display font-bold">
            {t("exemploNome")}
          </figcaption>
          <dl className="grid w-full grid-cols-3 text-center">
            {numerosDoExemplo.map((item) => (
              <div key={item.rotulo} className="flex flex-col-reverse">
                <dt className="text-xs text-texto-suave">{item.rotulo}</dt>
                <dd className={`font-display text-xl font-bold ${item.cor}`}>
                  {item.valor}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex gap-2">
            {EMBLEMAS_DO_EXEMPLO.map((chave) => (
              <Emblema key={chave} chave={chave} nivel={2} niveis={3} pequeno />
            ))}
          </div>
        </figure>
      </section>

      <ul className="grid gap-3 md:grid-cols-3">
        {RECURSOS.map(({ chave, emblema }) => (
          <li
            key={chave}
            className="flex gap-4 rounded-cartao bg-cartao p-4 md:flex-col md:p-5"
          >
            <Emblema chave={emblema} nivel={1} niveis={1} />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="font-display text-lg font-bold">
                {t(`recursos.${chave}.titulo`)}
              </h2>
              <p className="text-sm text-texto-suave">
                {t(`recursos.${chave}.texto`)}
              </p>
            </div>
          </li>
        ))}
      </ul>

      {jogos.length > 0 && (
        <section aria-labelledby="visitante-em-alta" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="visitante-em-alta" className="font-display text-2xl font-bold">
              {emAlta.length > 0 ? t("emAlta") : t("bemAvaliados")}
            </h2>
            <Link href="/jogos" className="text-sm font-bold text-primaria-clara">
              {t("verCatalogo")}
            </Link>
          </div>
          <ul className="grid grid-cols-3 gap-3 md:grid-cols-6">
            {jogos.map((jogo) => (
              <li key={jogo.id}>
                <Link
                  href={`/jogos/${jogo.slug}`}
                  title={jogo.title}
                  className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-cartao"
                >
                  {jogo.coverImageId && (
                    <Image
                      src={urlCapa(jogo.coverImageId)}
                      alt={jogo.title}
                      fill
                      sizes="(min-width: 768px) 196px, 33vw"
                      className="object-cover"
                    />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col items-center gap-3 rounded-cartao bg-cartao p-6 text-center">
        <h2 className="font-display text-2xl font-bold">{t("finalTitulo")}</h2>
        <Link href="/criar-conta" className={botaoPrincipal}>
          {t("criarConta")}
        </Link>
      </section>
    </div>
  );
}
