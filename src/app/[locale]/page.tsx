import { Suspense, ViewTransition } from "react";
import { getTranslations } from "next-intl/server";
import { AtividadeDeAmigos } from "@/components/AtividadeDeAmigos";
import { ComunidadeNoInicio } from "@/components/ComunidadeNoInicio";
import { DestaquesDoInicio } from "@/components/DestaquesDoInicio";
import { InicioVisitante } from "@/components/InicioVisitante";
import { Indicados } from "@/components/Indicados";
import { EmBreve } from "@/components/EmBreve";
import { Lancamentos } from "@/components/Lancamentos";
import { NovidadesNoInicio } from "@/components/NovidadesNoInicio";
import { NumerosDoSite } from "@/components/NumerosDoSite";
import { Saudacao } from "@/components/Saudacao";
import { SuasHoras } from "@/components/SuasHoras";
import { TopJogos } from "@/components/TopJogos";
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
  if (!sessao) {
    return (
      <>
        <InicioVisitante />
        {/* Lançamentos e comunidade lado a lado; no celular empilham */}
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          <Bloco altura="h-[320px]">
            <Lancamentos />
          </Bloco>
          <Bloco altura="h-[320px]">
            <ComunidadeNoInicio />
          </Bloco>
        </div>
      </>
    );
  }

  const t = await getTranslations("Inicio");

  return (
    <>
      <h1 className="sr-only">{t("titulo")}</h1>

      <div className="mb-5">
        <Saudacao />
      </div>

      {/* Computador: feed à esquerda e descobertas à direita. Celular: tudo empilha */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Bloco altura="h-[330px]">
            <DestaquesDoInicio />
          </Bloco>

          <Bloco altura="h-[420px]">
            <AtividadeDeAmigos />
          </Bloco>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* Sem esqueleto: enquanto não houver novidade publicada, não aparece */}
          <Suspense fallback={null}>
            <NovidadesNoInicio />
          </Suspense>

          <Bloco altura="h-[200px]">
            <SuasHoras />
          </Bloco>

          {/* Sem esqueleto: para quem não entrou, este bloco não existe */}
          <Suspense fallback={null}>
            <Indicados />
          </Suspense>

          <Bloco altura="h-[240px]">
            <EmBreve />
          </Bloco>

          <Bloco altura="h-[240px]">
            <Lancamentos />
          </Bloco>

          <Bloco altura="h-[420px]">
            <TopJogos />
          </Bloco>
        </div>
      </div>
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

        {/* Totais do site inteiro, embaixo das duas colunas */}
        {/* Sem esqueleto: o admin pode esconder este bloco */}
        <Suspense fallback={null}>
          <NumerosDoSite />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
