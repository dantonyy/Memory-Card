// Monta a URL da capa no IGDB. Tamanhos: t_cover_small, t_cover_big, t_720p...
// Fica num arquivo próprio (sem cache nem banco) para poder ser usado também
// em componentes que rodam no navegador.
export function urlCapa(coverImageId: string, tamanho = "t_cover_big") {
  return `https://images.igdb.com/igdb/image/upload/${tamanho}/${coverImageId}.jpg`;
}
