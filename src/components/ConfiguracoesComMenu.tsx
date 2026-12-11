import { Suspense } from "react";
import { Carregando } from "./Carregando";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Aparencia } from "./Aparencia";
import { EscolherBordaDoAvatar } from "./EscolherBordaDoAvatar";
import { EscolherFotoDoPerfil } from "./EscolherFotoDoPerfil";
import { EscolherCapaDoPerfil } from "./EscolherCapaDoPerfil";
import { FormularioPerfil } from "./FormularioPerfil";
import { MeusSeguidores } from "./MeusSeguidores";
import { PedidosDeSeguidor } from "./PedidosDeSeguidor";
import { PrivacidadeDaConta } from "./PrivacidadeDaConta";
import { SegurancaDaConta } from "./SegurancaDaConta";

const SECOES = ["perfil", "conta", "privacidade", "personalizacao"] as const;
type Secao = (typeof SECOES)[number];

// Links antigos (?secao=geral, avatar, capa) caem em "perfil"
const SECOES_ANTIGAS: Record<string, Secao> = {
  geral: "perfil",
  avatar: "perfil",
  capa: "perfil",
};

function lerSecao(valor?: string): Secao {
  if (valor && SECOES_ANTIGAS[valor]) return SECOES_ANTIGAS[valor];
  return SECOES.find((secao) => secao === valor) ?? "perfil";
}

// Configurações em seções, com menu na lateral (no celular vira uma faixa
// no topo, que rola para o lado). A seção aberta fica na URL: ?secao=privacidade
export async function ConfiguracoesComMenu({
  searchParams,
}: {
  searchParams: Promise<{ secao?: string }>;
}) {
  const t = await getTranslations("Configuracoes");
  const { secao } = await searchParams;
  const ativa = lerSecao(secao);

  const titulos: Record<Secao, string> = {
    perfil: t("secaoPerfil"),
    conta: t("secaoConta"),
    privacidade: t("secaoPrivacidade"),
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

      {/* Cada subseção tem o seu próprio título grande; o nome da seção aberta já
          aparece destacado no menu, então aqui ele fica só para leitores de tela. */}
      <section
        aria-labelledby="secao-titulo"
        className="flex min-w-0 max-w-xl flex-1 flex-col gap-10"
      >
        <h2 id="secao-titulo" className="sr-only">
          {titulos[ativa]}
        </h2>

        {ativa === "perfil" && (
          <>
            <section
              aria-labelledby="dados-titulo"
              className="flex flex-col gap-4"
            >
              <h2
                id="dados-titulo"
                className="font-display text-2xl font-semibold"
              >
                {t("dadosDoPerfil")}
              </h2>
              <FormularioPerfil />
            </section>
            <EscolherFotoDoPerfil />
            <EscolherBordaDoAvatar />
            <EscolherCapaDoPerfil />
          </>
        )}

        {ativa === "conta" && <SegurancaDaConta />}

        {ativa === "privacidade" && (
          <>
            <PrivacidadeDaConta />
            <Suspense fallback={<Carregando classe="h-24 rounded-cartao" />}>
              <PedidosDeSeguidor />
            </Suspense>
            <Suspense fallback={<Carregando classe="h-24 rounded-cartao" />}>
              <MeusSeguidores />
            </Suspense>
          </>
        )}

        {ativa === "personalizacao" && <Aparencia />}
      </section>
    </div>
  );
}
