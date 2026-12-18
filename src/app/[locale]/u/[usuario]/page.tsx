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
      <main className="pagina relative flex flex-col gap-6">
        {/* Brilho avermelhado atrás do cabeçalho (some para baixo e para os lados) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-10 -z-10 h-[380px] bg-[radial-gradient(70%_100%_at_60%_0%,rgba(190,30,70,.4),transparent_70%),linear-gradient(180deg,rgba(120,20,40,.25),transparent)]"
        />

        {/* Fundo da janela inteira (a capa escolhida pela pessoa) */}
        <Suspense fallback={null}>
          <CapaDoPerfil params={params} />
        </Suspense>

        {/* Computador: uma lateral só (cartão e conexões) e o conteúdo à direita.
            Celular: a lateral em cima e o conteúdo embaixo. */}
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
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
