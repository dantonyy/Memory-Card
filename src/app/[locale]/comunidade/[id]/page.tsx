import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { TransicaoPagina } from "@/components/TransicaoPagina";
import { UmaPostagem } from "@/components/UmaPostagem";

export default function PostagemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <TransicaoPagina>
      <main className="pagina">
        <Suspense fallback={<Carregando />}>
          <UmaPostagem params={params} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
