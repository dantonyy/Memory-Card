import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";
import { numerosVisiveisNaInicial } from "@/lib/configuracoes-do-site";
import { obterNumerosDoSite } from "@/lib/numeros-do-site";

// "O Memory Card em números": só totais do site inteiro, nada de uma pessoa.
export async function NumerosDoSite() {
  // A escolha do admin é lida a cada visita, para valer na hora
  await connection();
  if (!(await numerosVisiveisNaInicial())) return null;

  const [t, format, numeros] = await Promise.all([
    getTranslations("NumerosDoSite"),
    getFormatter(),
    obterNumerosDoSite(),
  ]);

  const itens = [
    { rotulo: t("usuarios"), valor: format.number(numeros.usuarios), cor: "text-texto" },
    { rotulo: t("ativos"), valor: format.number(numeros.ativos7d), cor: "text-primaria" },
    {
      rotulo: t("jogosNasBibliotecas"),
      valor: format.number(numeros.entradasBiblioteca),
      cor: "text-texto",
    },
    { rotulo: t("zerados"), valor: format.number(numeros.zerados), cor: "text-nota" },
    {
      rotulo: t("horas"),
      valor: `${format.number(numeros.horasJogadas)} h`,
      cor: "text-primaria",
    },
    { rotulo: t("avaliacoes"), valor: format.number(numeros.avaliacoes), cor: "text-texto" },
  ];

  return (
    <section aria-labelledby="numeros-do-site-titulo">
      <h2 id="numeros-do-site-titulo" className="font-display text-[22px]">
        {t("titulo")}
      </h2>
      <dl className="mt-3.5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {itens.map((item) => (
          <div
            key={item.rotulo}
            className="vidro flex flex-col-reverse rounded-[20px] border border-luz px-4 py-4"
          >
            <dt className="text-xs text-texto-suave">{item.rotulo}</dt>
            <dd className={`font-display text-2xl ${item.cor}`}>
              {item.valor}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
