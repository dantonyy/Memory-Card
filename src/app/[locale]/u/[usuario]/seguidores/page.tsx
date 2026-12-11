import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { ListaDePessoas } from "@/components/ListaDePessoas";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default function SeguidoresPage({
  params,
}: {
  params: Promise<{ usuario: string }>;
}) {
  return (
    <TransicaoPagina>
      <main className="flex flex-col gap-5 px-4 pb-6 md:px-6">
        <Suspense
          fallback={
            <Carregando />
          }
        >
          <ListaDePessoas params={params} tipo="seguidores" />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
