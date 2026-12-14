import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { PaginaDeTema } from "@/components/PaginaDeTema";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default function GeneroPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <TransicaoPagina>
      <main className="pagina">
        <Suspense fallback={<Carregando />}>
          <PaginaDeTema tipo="genero" params={params} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
