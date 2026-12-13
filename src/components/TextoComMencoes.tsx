import { Link } from "@/i18n/navigation";
import { PADRAO_DE_MENCAO } from "@/lib/postagens";

// Transforma "@usuario" em link, só para nomes que existem
export function TextoComMencoes({
  texto,
  existentes,
}: {
  texto: string;
  existentes: Set<string>;
}) {
  const partes: React.ReactNode[] = [];
  let fim = 0;

  for (const achado of texto.matchAll(PADRAO_DE_MENCAO)) {
    const nome = achado[2].replace(/\.+$/, "");
    if (!existentes.has(nome.toLowerCase())) continue;

    const inicio = (achado.index ?? 0) + achado[1].length;
    partes.push(texto.slice(fim, inicio));
    partes.push(
      <Link
        key={inicio}
        href={`/u/${nome.toLowerCase()}`}
        className="font-semibold text-primaria-clara"
      >
        @{nome}
      </Link>,
    );
    fim = inicio + nome.length + 1;
  }
  partes.push(texto.slice(fim));

  return <>{partes}</>;
}
