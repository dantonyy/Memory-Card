import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Aparencia } from "./Aparencia";
import { EscolherBordaDoAvatar } from "./EscolherBordaDoAvatar";
import { EscolherCapaDoPerfil } from "./EscolherCapaDoPerfil";
import { FormularioPerfil } from "./FormularioPerfil";
import { PrivacidadeDaConta } from "./PrivacidadeDaConta";
import { SegurancaDaConta } from "./SegurancaDaConta";

const SECOES = ["geral", "avatar", "capa", "personalizacao"] as const;
type Secao = (typeof SECOES)[number];

function lerSecao(valor?: string): Secao {
  return SECOES.find((secao) => secao === valor) ?? "geral";
}

// Configurações em seções, com menu na lateral (no celular vira uma faixa
// no topo, que rola para o lado). A seção aberta fica na URL: ?secao=avatar
export async function ConfiguracoesComMenu({
  searchParams,
}: {
  searchParams: Promise<{ secao?: string }>;
}) {
  const t = await getTranslations("Configuracoes");
  const { secao } = await searchParams;
  const ativa = lerSecao(secao);

  const titulos: Record<Secao, string> = {
    geral: t("secaoGeral"),
    avatar: t("secaoAvatar"),
    capa: t("secaoCapa"),
    personalizacao: t("secaoPersonalizacao"),
  };

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-8">
      <nav
        aria-label={t("menuDasSecoes")}
        className="-mx-6 flex gap-2 overflow-x-auto px-6 md:mx-0 md:w-64 md:shrink-0 md:flex-col md:overflow-visible md:px-0"
      >
        {SECOES.map((item) => (
          <Link
            key={item}
            href={`/configuracoes?secao=${item}`}
            scroll={false}
            aria-current={item === ativa ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center rounded-2xl border px-4 text-sm font-semibold ${
              item === ativa
                ? "border-primaria-clara bg-primaria/20"
                : "border-transparent bg-cartao shadow-suave"
            }`}
          >
            {titulos[item]}
          </Link>
        ))}
      </nav>

      <section
        aria-labelledby="secao-titulo"
        className="flex min-w-0 max-w-xl flex-1 flex-col gap-6"
      >
        <h2 id="secao-titulo" className="font-display text-2xl font-semibold">
          {titulos[ativa]}
        </h2>

        {ativa === "geral" && (
          <>
            <FormularioPerfil />
            <SegurancaDaConta />
            <PrivacidadeDaConta />
          </>
        )}

        {ativa === "avatar" && <EscolherBordaDoAvatar />}

        {ativa === "capa" && <EscolherCapaDoPerfil />}

        {ativa === "personalizacao" && <Aparencia />}
      </section>
    </div>
  );
}
