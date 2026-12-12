import { Logo } from "./Logo";

// Moldura das telas de acesso (entrar, criar conta e senha): um cartão no meio
// da tela, com o logo e o título. O formulário entra como "children".
export function CartaoDeAcesso({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <main className="pagina mx-auto w-full max-w-md">
      <div className="flex flex-col gap-5 rounded-cartao bg-cartao p-5 shadow-suave md:p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo tamanho={64} />
          <h1 className="font-display text-2xl font-bold">{titulo}</h1>
        </div>
        {children}
      </div>
    </main>
  );
}
