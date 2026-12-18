// Texto formatado das publicações (feito no editor visual, Tiptap).
//
// O navegador manda um JSON, mas o servidor nunca o guarda como veio: validarCorpo()
// reconstrói o conteúdo só com o que está na lista fechada abaixo e descarta o resto.
// O site desenha esse JSON com componentes React nossos, nunca como HTML cru.

export const TAMANHOS_DO_TEXTO = ["pequeno", "grande"] as const; // médio = o normal
export type TamanhoDoTexto = (typeof TAMANHOS_DO_TEXTO)[number];

// Cores de atalho da barra do editor (a pessoa também pode escolher qualquer outra)
export const CORES_DO_TEXTO = [
  "#A78BFA",
  "#22D3EE",
  "#5EEAD4",
  "#F87171",
  "#FB923C",
  "#FACC15",
  "#4ADE80",
  "#60A5FA",
  "#F472B6",
  "#FFFFFF",
  "#9CA3AF",
] as const;

export const TAMANHO_DO_CORPO = 2000; // em texto puro, igual ao da publicação

export type MarcaDoCorpo =
  | { type: "bold" | "italic" | "underline" | "strike" }
  | { type: "tamanho"; attrs: { valor: TamanhoDoTexto } }
  | { type: "textStyle"; attrs: { color: string } };

export type NoDoCorpo =
  | { type: "text"; text: string; marks?: MarcaDoCorpo[] }
  | { type: "icone"; attrs: { id: number } }
  | { type: "hardBreak" }
  | {
      type: "paragraph" | "blockquote" | "bulletList" | "orderedList" | "listItem";
      content?: NoDoCorpo[];
    };

export type CorpoDaPostagem = { type: "doc"; content: NoDoCorpo[] };

const PROFUNDIDADE_MAXIMA = 6;
const NOS_MAXIMOS = 600;

type Tipo = NoDoCorpo["type"];

// O que cada tipo de bloco aceita dentro de si
const FILHOS: Record<string, readonly Tipo[]> = {
  doc: ["paragraph", "bulletList", "orderedList", "blockquote"],
  blockquote: ["paragraph", "bulletList", "orderedList"],
  bulletList: ["listItem"],
  orderedList: ["listItem"],
  listItem: ["paragraph", "bulletList", "orderedList"],
  paragraph: ["text", "icone", "hardBreak"],
};

// Qualquer cor, mas só no formato #RRGGBB (nada de CSS solto)
const COR_VALIDA = /^#[0-9A-F]{6}$/;

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

class CorpoInvalido extends Error {}

function limparMarcas(marcas: unknown): MarcaDoCorpo[] | undefined {
  if (!Array.isArray(marcas)) return undefined;
  const achadas = new Map<string, MarcaDoCorpo>();
  for (const marca of marcas) {
    if (!ehObjeto(marca)) continue;
    const attrs = ehObjeto(marca.attrs) ? marca.attrs : {};
    switch (marca.type) {
      case "bold":
      case "italic":
      case "underline":
      case "strike":
        achadas.set(marca.type, { type: marca.type });
        break;
      case "tamanho":
        if (TAMANHOS_DO_TEXTO.some((t) => t === attrs.valor)) {
          achadas.set("tamanho", {
            type: "tamanho",
            attrs: { valor: attrs.valor as TamanhoDoTexto },
          });
        }
        break;
      case "textStyle": {
        const cor = typeof attrs.color === "string" ? attrs.color.toUpperCase() : "";
        if (COR_VALIDA.test(cor)) {
          achadas.set("textStyle", { type: "textStyle", attrs: { color: cor } });
        }
        break;
      }
      // Qualquer outra marca (link, código...) é descartada
    }
  }
  return achadas.size > 0 ? [...achadas.values()] : undefined;
}

function limparNo(
  no: unknown,
  pai: string,
  profundidade: number,
  contador: { nos: number },
): NoDoCorpo {
  if (!ehObjeto(no) || typeof no.type !== "string") throw new CorpoInvalido();
  if (profundidade > PROFUNDIDADE_MAXIMA || ++contador.nos > NOS_MAXIMOS) {
    throw new CorpoInvalido();
  }
  const tipo = no.type as Tipo;
  if (!FILHOS[pai]?.includes(tipo)) throw new CorpoInvalido();

  switch (tipo) {
    case "text": {
      if (typeof no.text !== "string" || no.text.length > TAMANHO_DO_CORPO) {
        throw new CorpoInvalido();
      }
      const marks = limparMarcas(no.marks);
      return marks ? { type: "text", text: no.text, marks } : { type: "text", text: no.text };
    }
    case "icone": {
      const id = ehObjeto(no.attrs) ? no.attrs.id : undefined;
      if (typeof id !== "number" || !Number.isInteger(id) || id < 1 || id > 999_999_999) {
        throw new CorpoInvalido();
      }
      // Nome e imagem do ícone não são guardados: o site busca pelo id
      return { type: "icone", attrs: { id } };
    }
    case "hardBreak":
      return { type: "hardBreak" };
    default: {
      const filhos = Array.isArray(no.content) ? no.content : [];
      const content = filhos.map((f) => limparNo(f, tipo, profundidade + 1, contador));
      return { type: tipo, ...(content.length > 0 ? { content } : {}) } as NoDoCorpo;
    }
  }
}

function emTexto(filhos: NoDoCorpo[] | undefined): string {
  return (filhos ?? [])
    .map((no) => {
      if (no.type === "text") return no.text;
      if (no.type === "icone") return `[[ic:${no.attrs.id}]]`;
      if (no.type === "hardBreak") return "\n";
      return "";
    })
    .join("");
}

function linhas(no: NoDoCorpo): string[] {
  switch (no.type) {
    case "paragraph":
      return [emTexto(no.content)];
    case "blockquote":
      return (no.content ?? []).flatMap(linhas);
    case "bulletList":
    case "orderedList":
      return (no.content ?? []).flatMap((item, i) => {
        const marcador = no.type === "bulletList" ? "- " : `${i + 1}. `;
        const dentro = (item.type === "listItem" ? (item.content ?? []) : []).flatMap(linhas);
        return dentro.map((linha, j) => (j === 0 ? marcador : "  ") + linha);
      });
    default:
      return [];
  }
}

// A versão em texto puro: é o que vai para a coluna "text" (menções, notificações,
// busca e o tamanho máximo continuam funcionando em cima dela)
export function corpoParaTexto(corpo: CorpoDaPostagem): string {
  return corpo.content.flatMap(linhas).join("\n").trim();
}

export type ResultadoDoCorpo =
  | { ok: true; corpo: CorpoDaPostagem; texto: string }
  | { ok: false };

// Confere o que veio do navegador e devolve uma cópia limpa
export function validarCorpo(bruto: unknown): ResultadoDoCorpo {
  try {
    if (!ehObjeto(bruto) || bruto.type !== "doc" || !Array.isArray(bruto.content)) {
      return { ok: false };
    }
    const contador = { nos: 0 };
    const content = bruto.content.map((no) => limparNo(no, "doc", 1, contador));
    const corpo: CorpoDaPostagem = { type: "doc", content };
    return { ok: true, corpo, texto: corpoParaTexto(corpo) };
  } catch (erro) {
    if (erro instanceof CorpoInvalido) return { ok: false };
    throw erro;
  }
}
