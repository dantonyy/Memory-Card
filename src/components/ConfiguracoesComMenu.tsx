import { Suspense } from "react";
import { Carregando } from "./Carregando";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Aparencia } from "./Aparencia";
import { Conexoes } from "./Conexoes";
import { ContasDeJogos } from "./ContasDeJogos";
import { VisibilidadeDasConexoes } from "./VisibilidadeDasConexoes";
import { EscolherBordaDoAvatar } from "./EscolherBordaDoAvatar";
import { EscolherFotoDoPerfil } from "./EscolherFotoDoPerfil";
import { EscolherCapaDoPerfil } from "./EscolherCapaDoPerfil";
import { FormularioPerfil } from "./FormularioPerfil";
import { MeusSeguidores } from "./MeusSeguidores";
import { PedidosDeSeguidor } from "./PedidosDeSeguidor";
import { PrivacidadeDaConta } from "./PrivacidadeDaConta";
import { SegurancaDaConta } from "./SegurancaDaConta";

const SECOES = [
  "perfil",
  "conta",
  "privacidade",
  "conexoes",
  "personalizacao",
] as const;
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
  searchParams: Promise<{ secao?: string; steam?: string; discord?: string; error?: string }>;
}) {
  const t = await getTranslations("Configuracoes");
  const { secao } = await searchParams;
  const ativa = lerSecao(secao);

  const titulos: Record<Secao, string> = {
    perfil: t("secaoPerfil"),
    conta: t("secaoConta"),
    privacidade: t("secaoPrivacidade"),
    conexoes: t("secaoConexoes"),
    personalizacao: t("secaoPersonalizacao"),
  };

  // Cada bloco vira um cartão. Se o componente não mostrar nada, o cartão some.
  const cartao = "rounded-cartao bg-cartao p-4 empty:hidden md:p-6";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
      <nav
        aria-label={t("menuDasSecoes")}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0 lg:flex-col lg:overflow-visible lg:rounded-cartao lg:bg-cartao lg:p-3"
      >
        {SECOES.map((item) => (
          <Link
            key={item}
            href={`/configuracoes?secao=${item}`}
            scroll={false}
            aria-current={item === ativa ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center rounded-full px-5 text-sm font-semibold ${
              item === ativa
                ? "bg-primaria text-sobre-primaria"
                : "bg-cartao text-texto lg:hover:bg-cartao-2"
            }`}
          >
            {titulos[item]}
          </Link>
        ))}
      </nav>

      {/* O nome da seção aberta já aparece destacado no menu,
          então aqui ele fica só para leitores de tela. */}
      <section
        aria-labelledby="secao-titulo"
        className="flex min-w-0 max-w-4xl flex-col gap-4"
      >
        <h2 id="secao-titulo" className="sr-only">
          {titulos[ativa]}
        </h2>

        {ativa === "perfil" && (
          <>
            <section
              aria-labelledby="dados-titulo"
              className={`${cartao} flex flex-col gap-4`}
            >
              <h2 id="dados-titulo" className="font-display text-lg font-bold">
                {t("dadosDoPerfil")}
              </h2>
              <FormularioPerfil />
            </section>
            <div className={cartao}>
              <EscolherFotoDoPerfil />
            </div>
            <div className={cartao}>
              <EscolherBordaDoAvatar />
            </div>
            <div className={cartao}>
              <EscolherCapaDoPerfil />
            </div>
          </>
        )}

        {ativa === "conta" && (
          <div className={cartao}>
            <SegurancaDaConta />
          </div>
        )}

        {ativa === "privacidade" && (
          <>
            <div className={cartao}>
              <PrivacidadeDaConta />
            </div>
            <div className={cartao}>
              <Suspense fallback={<Carregando classe="h-24 rounded-2xl" />}>
                <PedidosDeSeguidor />
              </Suspense>
            </div>
            <div className={cartao}>
              <Suspense fallback={<Carregando classe="h-24 rounded-2xl" />}>
                <MeusSeguidores />
              </Suspense>
            </div>
          </>
        )}

        {/* Os blocos de Conexões já vêm em cartões próprios */}
        {ativa === "conexoes" && (
          <>
            <Suspense fallback={<Carregando classe="h-24 rounded-cartao" />}>
              <Conexoes searchParams={searchParams} />
            </Suspense>
            <Suspense fallback={<Carregando classe="h-24 rounded-cartao" />}>
              <ContasDeJogos />
            </Suspense>
            <Suspense fallback={<Carregando classe="h-24 rounded-cartao" />}>
              <VisibilidadeDasConexoes />
            </Suspense>
          </>
        )}

        {ativa === "personalizacao" && (
          <div className={cartao}>
            <Aparencia />
          </div>
        )}
      </section>
    </div>
  );
}
