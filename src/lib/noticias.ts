import { XMLParser } from "fast-xml-parser";
import { cacheLife } from "next/cache";

export const FONTES = [
  {
    id: "ign",
    nome: "IGN Brasil",
    url: "https://br.ign.com/feed.xml",
    site: "https://br.ign.com",
    icone: "https://br.ign.com/apple-touch-icon.png",
  },
  {
    id: "adrenaline",
    nome: "Adrenaline",
    url: "https://www.adrenaline.com.br/feed/",
    site: "https://www.adrenaline.com.br",
    icone: "https://www.adrenaline.com.br/wp-content/uploads/2023/04/cropped-favicon-192x192.jpg",
  },
  {
    id: "canaltech",
    nome: "Canaltech Games",
    url: "https://canaltech.com.br/rss/games/",
    site: "https://canaltech.com.br/games/",
    icone: "https://canaltech.com.br/apple-touch-icon.png",
  },
] as const;

export type FonteId = (typeof FONTES)[number]["id"];

export type Noticia = {
  fonte: FonteId;
  titulo: string;
  resumo: string;
  link: string;
  data: string; // formato ISO
};

// Uma tag do XML vem como texto simples ou como objeto, quando tem atributos.
type Tag = string | { "#text"?: string; "@_href"?: string; "@_rel"?: string } | undefined;

type Item = {
  title?: Tag;
  link?: Tag | Tag[];
  description?: Tag;
  summary?: Tag;
  pubDate?: Tag;
  published?: Tag;
  updated?: Tag;
  category?: Tag[];
};

const parser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
  processEntities: false, // as entidades são convertidas em decodificar()
  isArray: (nome) => ["item", "entry", "category"].includes(nome),
});

const ENTIDADES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  hellip: "…", ndash: "–", mdash: "—",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
};

function decodificar(valor: string) {
  return valor.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (original, codigo: string) => {
    if (codigo[0] !== "#") return ENTIDADES[codigo] ?? original;
    const hexa = codigo[1] === "x" || codigo[1] === "X";
    const numero = parseInt(codigo.slice(hexa ? 2 : 1), hexa ? 16 : 10);
    return numero <= 0x10ffff ? String.fromCodePoint(numero) : original;
  });
}

function texto(tag: Tag) {
  if (typeof tag === "string") return tag;
  return tag?.["#text"] ?? "";
}

// Tira o HTML e deixa só o texto.
function limpar(tag: Tag) {
  const semTags = decodificar(texto(tag)).replace(/<[^>]*>/g, " ");
  return decodificar(semTags).replace(/\s+/g, " ").trim();
}

function pegarLink(link: Tag | Tag[]): string {
  if (Array.isArray(link)) {
    const principal = link.find((l) => typeof l === "object" && l["@_rel"] === "alternate");
    return pegarLink(principal ?? link[0]);
  }
  const href = typeof link === "object" ? link["@_href"] : undefined;
  return decodificar(href ?? texto(link)).trim();
}

async function lerFonte(id: FonteId): Promise<Noticia[]> {
  "use cache";

  const fonte = FONTES.find((f) => f.id === id)!;

  try {
    const resposta = await fetch(fonte.url, {
      headers: { "User-Agent": "Mozilla/5.0 GAMEmora" },
      signal: AbortSignal.timeout(10000),
    });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);

    const xml = parser.parse(await resposta.text());
    const itens: Item[] = xml.rss?.channel?.item ?? xml.feed?.entry ?? [];

    const noticias = itens.flatMap((item) => {
      const titulo = limpar(item.title);
      const link = pegarLink(item.link);
      const data = new Date(texto(item.pubDate ?? item.published ?? item.updated));

      if (!titulo || !link.startsWith("http") || isNaN(data.getTime())) return [];
      // A IGN mistura ofertas de loja no meio das notícias
      if (id === "ign" && /\bOFF\b|oferta|cupom|desconto|promoção/i.test(titulo)) return [];

      // O Adrenaline também publica hardware: fica só o que tem a categoria "Games"
      if (
        id === "adrenaline" &&
        !item.category?.some((c) => limpar(c) === "Games")
      ) {
        return [];
      }

      const resumo = limpar(item.description ?? item.summary);

      return [{
        fonte: id,
        titulo,
        resumo: resumo.length > 180 ? `${resumo.slice(0, 180).trim()}…` : resumo,
        link,
        data: data.toISOString(),
      }];
    });

    cacheLife("hours");
    return noticias;
  } catch (erro) {
    console.error(`Falha ao ler o feed ${fonte.nome}:`, erro);
    cacheLife("minutes"); // se falhar, tenta de novo logo
    return [];
  }
}

export async function buscarNoticias(): Promise<Noticia[]> {
  const listas = await Promise.all(FONTES.map((f) => lerFonte(f.id)));
  return listas.flat().sort((a, b) => b.data.localeCompare(a.data));
}
