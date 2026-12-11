import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { DetalhesDoJogo } from "@/components/DetalhesDoJogo";
import { TransicaoPagina } from "@/components/TransicaoPagina";

// Ler o params é um dado da requisição: fica num componente dentro do <Suspense>
async function ConteudoDoJogo({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DetalhesDoJogo slug={slug} />;
}

export default function JogoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <TransicaoPagina>
      <main className="px-4 pb-6 md:px-6">
        <Suspense
          fallback={
            <Carregando classe="h-[420px] rounded-[32px]" />
          }
        >
          <ConteudoDoJogo params={params} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
