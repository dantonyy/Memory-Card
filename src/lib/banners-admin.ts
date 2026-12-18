// Tipos e regras compartilhados entre a tela /admin/banners e as ações do servidor.
// (Fica fora do arquivo "use server": ali só podem sair funções assíncronas.)

export type JogoDoBanner = "GENSHIN" | "HSR";
export type TipoDoBanner = "personagem" | "arma";

// Código do banner em cada jogo: Genshin 301 = personagem, 302 = arma;
// Honkai 11 = personagem, 12 = cone de luz
export const CODIGO_DO_BANNER: Record<
  JogoDoBanner,
  Record<TipoDoBanner, string>
> = {
  GENSHIN: { personagem: "301", arma: "302" },
  HSR: { personagem: "11", arma: "12" },
};

export function tipoDoCodigo(
  jogo: JogoDoBanner,
  codigo: string,
): TipoDoBanner | null {
  const tipos = CODIGO_DO_BANNER[jogo];
  if (codigo === tipos.personagem) return "personagem";
  if (codigo === tipos.arma) return "arma";
  return null;
}

// O que o formulário envia. As datas vão como "AAAA-MM-DDTHH:mm" e valem em UTC.
export type DadosDoBanner = {
  // Só ao editar
  id?: number;
  jogo: JogoDoBanner;
  tipo: TipoDoBanner;
  // Chave do item em destaque (Genshin: nameKey; Honkai: itemId)
  destaque: string;
  // Outros itens em destaque (4★ e o segundo 5★ da arma), pela mesma chave
  extras: string[];
  nome: string;
  versao: string;
  inicio: string;
  fim: string;
  publicar: boolean;
};

export type ResultadoDoSalvar =
  | { ok: true }
  | { ok: false; erro: "permissao" | "invalido" | "existe" };

// Um banner como a tela mostra
export type BannerDaTela = {
  id: number;
  jogo: JogoDoBanner;
  // null = tipo que não se edita aqui (colaboração, crônica)
  tipo: TipoDoBanner | null;
  nome: string;
  versao: string;
  inicio: string;
  fim: string;
  destaque: string;
  destaqueNome: string;
  extras: string[];
  extrasNomes: string[];
  rascunho: boolean;
  manual: boolean;
};

// Um item do catálogo, para escolher no formulário
export type ItemDoCatalogo = {
  jogo: JogoDoBanner;
  chave: string;
  nome: string;
  raridade: number;
  personagem: boolean;
};
