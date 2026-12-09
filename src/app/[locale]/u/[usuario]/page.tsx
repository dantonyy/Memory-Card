import { Suspense } from "react";
import { BibliotecaDoPerfil } from "@/components/BibliotecaDoPerfil";
import { CabecalhoDoPerfil } from "@/components/CabecalhoDoPerfil";
import { CartoesGacha } from "@/components/CartoesGacha";
import { ResumoGacha } from "@/components/ResumoGacha";
import { TransicaoPagina } from "@/components/TransicaoPagina";
import { VitrineDoPerfil } from "@/components/VitrineDoPerfil";

export default function PerfilPublicoPage({
  params,
  searchParams,
}: {
  params: Promise<{ usuario: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <TransicaoPagina>
      <main className="flex flex-col gap-8 px-4 pb-6 md:px-6">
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
          <VitrineDoPerfil params={params} />
        </Suspense>

        <Suspense fallback={null}>
          <ResumoGacha params={params} />
        </Suspense>

        <Suspense fallback={null}>
          <CartoesGacha params={params} />
        </Suspense>

        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="h-64 animate-pulse rounded-cartao bg-cartao"
            />
          }
        >
          <BibliotecaDoPerfil params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
