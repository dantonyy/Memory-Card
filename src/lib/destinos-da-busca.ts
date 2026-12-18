import { getTranslations } from "next-intl/server";

// Páginas que a busca sabe achar (usada no cabeçalho do celular e na barra lateral)
const DESTINOS_DA_BUSCA = [
  { chave: "inicio", href: "/" },
  { chave: "jogos", href: "/jogos" },
  { chave: "biblioteca", href: "/biblioteca" },
  { chave: "comunidade", href: "/comunidade" },
  { chave: "noticias", href: "/noticias" },
  { chave: "configuracoes", href: "/configuracoes" },
  { chave: "aparencia", href: "/configuracoes" },
  { chave: "conexoes", href: "/configuracoes?secao=conexoes" },
] as const;

// Rótulos e palavras-chave já traduzidos: o filtro roda no navegador
export async function destinosDaBusca() {
  const tBusca = await getTranslations("BuscaGlobal");

  return DESTINOS_DA_BUSCA.map((destino) => ({
    href: destino.href,
    rotulo: tBusca(`destinos.${destino.chave}.rotulo`),
    palavras: tBusca(`destinos.${destino.chave}.palavras`),
  }));
}
