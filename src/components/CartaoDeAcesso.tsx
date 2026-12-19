// Moldura das telas de acesso (entrar, criar conta e senha): um cartão de vidro
// no meio da tela, com o título e um subtítulo curto. O formulário entra como "children".
export function CartaoDeAcesso({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="pagina mx-auto w-full max-w-[440px] md:mt-8">
      <div className="vidro flex flex-col gap-3.5 rounded-[20px] border border-luz p-5 md:p-6">
        <div>
          <h1 className="font-display text-[32px] leading-tight">{titulo}</h1>
          {subtitulo && (
            <p className="text-sm text-texto-suave">{subtitulo}</p>
          )}
        </div>
        {children}
      </div>
    </main>
  );
}
