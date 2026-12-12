import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { ListaDePessoas } from "@/components/ListaDePessoas";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default function SeguindoPage({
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
          <ListaDePessoas params={params} tipo="seguindo" />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
