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
      <main className="pagina flex flex-col gap-5">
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
