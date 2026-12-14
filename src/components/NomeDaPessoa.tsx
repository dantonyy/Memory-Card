import { Link } from "@/i18n/navigation";
import { SeloDeCargo, type Papel } from "./SeloDeCargo";

// Cabeçalho de publicações e atividades: nome e selo do cargo (o @ fica na linha da data)
export function NomeDaPessoa({
  name,
  username,
  papel,
}: {
  name: string;
  username: string | null;
  papel?: Papel;
}) {
  const conteudo = (
    <>
      <span className="font-bold text-texto">{name}</span>
      {papel && papel !== "USUARIO" && (
        <span className="ml-1">
          <SeloDeCargo papel={papel} />
        </span>
      )}
    </>
  );

  // Conta sem usuário ainda não tem perfil para abrir
  return username ? (
    <Link href={`/u/${username}`} className="break-words hover:underline">
      {conteudo}
    </Link>
  ) : (
    <span className="break-words">{conteudo}</span>
  );
}
