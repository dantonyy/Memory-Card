import { Suspense, ViewTransition } from "react";
import { getTranslations } from "next-intl/server";
import { AtividadeDeAmigos } from "@/components/AtividadeDeAmigos";
import { ContinuarJogando } from "@/components/ContinuarJogando";
import { DestaqueEmAlta } from "@/components/DestaqueEmAlta";
import { NovosJogos } from "@/components/NovosJogos";
import { NumerosDoSite } from "@/components/NumerosDoSite";
import { Saudacao } from "@/components/Saudacao";
import { SuasHoras } from "@/components/SuasHoras";
import { TransicaoPagina } from "@/components/TransicaoPagina";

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

export default async function Home() {
  const t = await getTranslations("Inicio");

  return (
    <TransicaoPagina>
      <main className="px-4 pt-2 pb-6 md:px-6 md:pt-5">
        <h1 className="sr-only">{t("titulo")}</h1>

        <div className="mb-5">
          <Saudacao />
        </div>

        {/* Duas colunas no desktop; no celular tudo empilha */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex min-w-0 flex-col gap-6">
            <Bloco altura="h-[200px] md:h-[232px]">
              <DestaqueEmAlta />
            </Bloco>

            <Bloco altura="h-[260px]">
              <NovosJogos />
            </Bloco>
          </div>

          <div className="flex min-w-0 flex-col gap-6">
            <Bloco altura="h-[290px]">
              <ContinuarJogando />
            </Bloco>

            <Bloco altura="h-[200px]">
              <SuasHoras />
            </Bloco>

            <Bloco altura="h-[320px]">
              <AtividadeDeAmigos />
            </Bloco>
          </div>
        </div>

        {/* Totais do site inteiro, embaixo das duas colunas */}
        <div className="mt-6">
          <Bloco altura="h-[190px] md:h-[150px]">
            <NumerosDoSite />
          </Bloco>
        </div>
      </main>
    </TransicaoPagina>
  );
}
