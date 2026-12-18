import { Suspense, ViewTransition } from "react";
import { getTranslations } from "next-intl/server";
import { AtividadeDosAmigos } from "@/components/AtividadeDosAmigos";
import { ComunidadeNoInicio } from "@/components/ComunidadeNoInicio";
import { ContinuarJogando } from "@/components/ContinuarJogando";
import { DestaquesDoInicio } from "@/components/DestaquesDoInicio";
import { InicioVisitante } from "@/components/InicioVisitante";
import { PostsDeQuemSegue } from "@/components/PostsDeQuemSegue";
import { BannersNoAr } from "@/components/BannersNoAr";
import { DescobrirNoInicio } from "@/components/DescobrirNoInicio";
import { Lancamentos } from "@/components/Lancamentos";
import { NumerosDoSite } from "@/components/NumerosDoSite";
import { Saudacao } from "@/components/Saudacao";
import { SuasHoras } from "@/components/SuasHoras";
import { TransicaoPagina } from "@/components/TransicaoPagina";
import { obterSessao } from "@/lib/sessao";

function Esqueleto({ classe }: { classe: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-cartao bg-cartao ${classe}`}
    />
  );
}

// Um bloco da página: mostra o esqueleto e, quando o conteúdo chega, ele entra suave
function Bloco({
  altura,
  children,
}: {
  altura: string;
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <ViewTransition exit="bloco-sai" default="none">
          <Esqueleto classe={altura} />
        </ViewTransition>
      }
    >
      <ViewTransition enter="bloco-entra" default="none">
        {children}
      </ViewTransition>
    </Suspense>
  );
}

// Quem entrou vê o seu painel; visitante vê a apresentação do site
async function Conteudo() {
  const sessao = await obterSessao();
  // Totais do site inteiro. Sem esqueleto: o admin pode esconder este bloco
  const numeros = (
    <Suspense fallback={null}>
      <NumerosDoSite />
    </Suspense>
  );
  if (!sessao) {
    return (
      <InicioVisitante>
        {/* Lançamentos e comunidade lado a lado; no celular empilham */}
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Bloco altura="h-[320px]">
            <Lancamentos />
          </Bloco>
          <Bloco altura="h-[320px]">
            <ComunidadeNoInicio />
          </Bloco>
        </div>
        {numeros}
      </InicioVisitante>
    );
  }

  const t = await getTranslations("Inicio");

  return (
    <>
      <h1 className="sr-only">{t("titulo")}</h1>

      <div className="mb-6">
        <Saudacao />
      </div>

      <div className="flex flex-col gap-6">
        {/* Carrossel na largura toda */}
        <Bloco altura="h-[490px]">
          <DestaquesDoInicio />
        </Bloco>

        {/* Faixa "Continuar jogando": sem esqueleto, some quando não há nada sendo jogado */}
        <Suspense fallback={null}>
          <ContinuarJogando />
        </Suspense>

        {/* Computador: à esquerda os posts de quem você segue e os novos jogos; à direita
            as coisas pessoais (Suas horas e Atividade de amigos). Celular: tudo empilha. */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-8">
            <Bloco altura="h-[200px]">
              <PostsDeQuemSegue />
            </Bloco>

            <Bloco altura="h-[360px]">
              <DescobrirNoInicio />
            </Bloco>

            <Bloco altura="h-[170px]">
              <BannersNoAr />
            </Bloco>
          </div>

          <div className="flex min-w-0 flex-col gap-6">
            <Bloco altura="h-[230px]">
              <SuasHoras />
            </Bloco>

            <Bloco altura="h-[280px]">
              <AtividadeDosAmigos />
            </Bloco>
          </div>
        </div>

      </div>

      {numeros}
    </>
  );
}

export default function Home() {
  return (
    <TransicaoPagina>
      <main className="pagina">
        {/* A sessão vem dos cookies, por isso fica dentro de Suspense */}
        <Suspense fallback={<Esqueleto classe="h-[420px]" />}>
          <Conteudo />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
