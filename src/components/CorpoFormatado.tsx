import Image from "next/image";
import type {
  CorpoDaPostagem,
  MarcaDoCorpo,
  NoDoCorpo,
} from "@/lib/corpo-da-postagem";
import { CLASSE_DO_TAMANHO, CLASSES_DO_CORPO } from "@/lib/estilo-do-corpo";
import { TextoComMencoes } from "./TextoComMencoes";
import type { IconeDoTexto } from "./TextoDaPostagem";

type Contexto = {
  existentes: Set<string>;
  icones: Map<number, IconeDoTexto>;
};

// Cada marca vira um elemento nosso (nunca HTML vindo do navegador)
function comMarcas(conteudo: React.ReactNode, marcas: MarcaDoCorpo[] = []) {
  return marcas.reduce<React.ReactNode>((dentro, marca) => {
    switch (marca.type) {
      case "bold":
        return <strong>{dentro}</strong>;
      case "italic":
        return <em>{dentro}</em>;
      case "underline":
        return <u>{dentro}</u>;
      case "strike":
        return <s>{dentro}</s>;
      case "tamanho":
        return (
          <span className={CLASSE_DO_TAMANHO[marca.attrs.valor]}>{dentro}</span>
        );
      case "textStyle":
        return <span style={{ color: marca.attrs.color }}>{dentro}</span>;
    }
  }, conteudo);
}

function desenhar(no: NoDoCorpo, chave: string, ctx: Contexto): React.ReactNode {
  const filhos = (lista?: NoDoCorpo[]) =>
    (lista ?? []).map((filho, i) => desenhar(filho, `${chave}.${i}`, ctx));

  switch (no.type) {
    case "text":
      return (
        <span key={chave}>
          {comMarcas(
            <TextoComMencoes texto={no.text} existentes={ctx.existentes} />,
            no.marks,
          )}
        </span>
      );
    case "icone": {
      // Ícone que não existe mais some do texto
      const icone = ctx.icones.get(no.attrs.id);
      if (!icone) return null;
      return (
        <Image
          key={chave}
          src={icone.imageUrl}
          alt={icone.name}
          title={icone.name}
          width={48}
          height={48}
          className="mx-0.5 inline-block h-12 w-12 rounded-lg object-contain align-middle"
        />
      );
    }
    case "hardBreak":
      return <br key={chave} />;
    case "paragraph":
      return (
        <p key={chave}>{no.content?.length ? filhos(no.content) : <br />}</p>
      );
    case "blockquote":
      return <blockquote key={chave}>{filhos(no.content)}</blockquote>;
    case "bulletList":
      return <ul key={chave}>{filhos(no.content)}</ul>;
    case "orderedList":
      return <ol key={chave}>{filhos(no.content)}</ol>;
    case "listItem":
      return <li key={chave}>{filhos(no.content)}</li>;
  }
}

// O texto formatado de uma publicação (o corpo já foi conferido por validarCorpo)
export function CorpoFormatado({
  corpo,
  existentes,
  icones,
}: {
  corpo: CorpoDaPostagem;
  existentes: Set<string>;
  icones: Map<number, IconeDoTexto>;
}) {
  return (
    <div
      className={`${CLASSES_DO_CORPO} text-[15px] leading-relaxed break-words`}
    >
      {corpo.content.map((no, i) => desenhar(no, String(i), { existentes, icones }))}
    </div>
  );
}
