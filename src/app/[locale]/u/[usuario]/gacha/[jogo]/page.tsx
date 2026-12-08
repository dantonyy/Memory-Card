import { Suspense } from "react";
import { EstatisticasGacha } from "@/components/EstatisticasGacha";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default function EstatisticasGachaPage({
  params,
}: {
  params: Promise<{ usuario: string; jogo: string }>;
}) {
  return (
    <TransicaoPagina>
      <main className="flex flex-col gap-6 px-4 pb-6 md:px-6">
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="h-64 animate-pulse rounded-cartao bg-cartao"
            />
          }
        >
          <EstatisticasGacha params={params} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
