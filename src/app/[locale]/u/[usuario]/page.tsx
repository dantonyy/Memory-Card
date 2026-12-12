import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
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
      <main className="flex flex-col gap-6 px-4 pb-6 md:px-6">
        {/* Fundo da janela inteira (a capa escolhida pela pessoa) */}
        <Suspense fallback={null}>
          <CapaDoPerfil params={params} />
        </Suspense>

        <div className="md:pt-4">
          <Suspense fallback={<Carregando classe="h-40 rounded-cartao" />}>
            <CabecalhoDoPerfil params={params} />
          </Suspense>
        </div>

        <Suspense fallback={null}>
          <AbasDoPerfil params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
