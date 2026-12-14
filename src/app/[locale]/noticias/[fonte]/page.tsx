import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { PaginaDaFonte } from "@/components/PaginaDaFonte";
import { TransicaoPagina } from "@/components/TransicaoPagina";

// Ler o params é um dado da requisição: fica num componente dentro do <Suspense>
async function ConteudoDaFonte({
  params,
}: {
  params: Promise<{ fonte: string }>;
}) {
  const { fonte } = await params;
  return <PaginaDaFonte id={fonte} />;
}

export default function FontePage({
  params,
}: {
  params: Promise<{ fonte: string }>;
}) {
  return (
    <TransicaoPagina>
      <main className="pagina">
        <Suspense fallback={<Carregando classe="h-[420px] rounded-cartao" />}>
          <ConteudoDaFonte params={params} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
