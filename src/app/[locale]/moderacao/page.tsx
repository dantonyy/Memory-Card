import { Suspense } from "react";
import { CabecalhoDaModeracao, TituloDaModeracao } from "@/components/CabecalhoDaModeracao";
import { Carregando } from "@/components/Carregando";
import { PainelDeModeracao } from "@/components/PainelDeModeracao";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function ModeracaoPage() {
  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-[18px]">
        {/* Ler quem está logado só dá em tempo de requisição: <Suspense> */}
        <Suspense fallback={<TituloDaModeracao />}>
          <CabecalhoDaModeracao />
        </Suspense>
        <Suspense fallback={<Carregando />}>
          <PainelDeModeracao />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
