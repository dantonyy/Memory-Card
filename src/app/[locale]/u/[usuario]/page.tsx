import { Suspense } from "react";
import { AbasDoPerfil } from "@/components/AbasDoPerfil";
import { CabecalhoDoPerfil } from "@/components/CabecalhoDoPerfil";
import { CapaDoPerfil } from "@/components/CapaDoPerfil";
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
      <main className="flex flex-col gap-8 px-4 pb-6 md:px-6">
        {/* Fundo da janela inteira (a capa escolhida pela pessoa) */}
        <Suspense fallback={null}>
          <CapaDoPerfil params={params} />
        </Suspense>

        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="h-40 animate-pulse rounded-cartao bg-cartao"
            />
          }
        >
          <CabecalhoDoPerfil params={params} />
        </Suspense>

        <Suspense fallback={null}>
          <AbasDoPerfil params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
