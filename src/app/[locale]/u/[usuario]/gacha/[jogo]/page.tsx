import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { EstatisticasGacha } from "@/components/EstatisticasGacha";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default function EstatisticasGachaPage({
  params,
}: {
  params: Promise<{ usuario: string; jogo: string }>;
}) {
  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <Suspense
          fallback={
            <Carregando />
          }
        >
          <EstatisticasGacha params={params} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
