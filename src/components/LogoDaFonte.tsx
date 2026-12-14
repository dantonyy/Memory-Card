// Ícone que o próprio portal publica, carregado direto do site dele.
// O nome sempre aparece ao lado, por isso a imagem não precisa de texto (alt="").
export function LogoDaFonte({
  icone,
  classe = "size-5 rounded",
}: {
  icone: string;
  classe?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={icone}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`shrink-0 object-cover ${classe}`}
    />
  );
}
