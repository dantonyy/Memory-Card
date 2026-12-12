import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { AbasDoPerfil } from "@/components/AbasDoPerfil";
import { CabecalhoDoPerfil } from "@/components/CabecalhoDoPerfil";
import { CapaDoPerfil } from "@/components/CapaDoPerfil";
import { ConexoesDaLateral } from "@/components/ConexoesDaLateral";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default function PerfilPublicoPage({
  params,
  searchParams,
}: {
  params: Promise<{ usuario: string }>;
  searchParams: Promise<{ aba?: string; status?: string }>;
}) {
  return (
    <TransicaoPagina>
      <main className="flex flex-col gap-6 px-4 pb-6 md:px-6">
        {/* Fundo da janela inteira (a capa escolhida pela pessoa) */}
        <Suspense fallback={null}>
          <CapaDoPerfil params={params} />
        </Suspense>

        {/* Computador: uma lateral só (cartão e conexões) e o conteúdo à direita.
            Celular: a lateral em cima e o conteúdo embaixo. */}
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:pt-4 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <Suspense fallback={<Carregando classe="h-96 rounded-cartao" />}>
              <CabecalhoDoPerfil params={params} />
            </Suspense>
            <Suspense fallback={null}>
              <ConexoesDaLateral params={params} />
            </Suspense>
          </div>

          <div className="min-w-0">
            <Suspense fallback={null}>
              <AbasDoPerfil params={params} searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </main>
    </TransicaoPagina>
  );
}
