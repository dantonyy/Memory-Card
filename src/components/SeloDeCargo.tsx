import { useTranslations } from "next-intl";

export type Papel = "USUARIO" | "MODERADOR" | "ADMIN";

// Selo que aparece ao lado do nome de quem tem cargo. Serve tanto em componente
// de servidor quanto de navegador. Para usuário comum não desenha nada.
export function SeloDeCargo({
  papel,
  comTexto = false,
}: {
  papel: Papel | null | undefined;
  // No perfil há espaço para o nome do cargo; nas listas fica só o ícone
  comTexto?: boolean;
}) {
  const t = useTranslations("Cargos");
  if (!papel || papel === "USUARIO") return null;

  const nome = t(papel);
  const cor = papel === "ADMIN" ? "text-primaria-clara" : "text-menta";
  const icone = (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6z" />
      {papel === "ADMIN" ? (
        // estrela
        <path
          d="M12 8l1.2 2.5 2.8.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.4z"
          fill="currentColor"
          strokeWidth="1"
        />
      ) : (
        <path d="M8.5 12l2.5 2.5 4.5-4.5" />
      )}
    </svg>
  );

  if (comTexto) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-white/[.08] px-3 py-1 text-xs font-bold ${cor}`}
      >
        {icone}
        {nome}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={nome}
      title={nome}
      className={`inline-flex shrink-0 align-middle ${cor}`}
    >
      {icone}
    </span>
  );
}
