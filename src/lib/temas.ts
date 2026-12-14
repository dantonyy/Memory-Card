import { GENEROS, PLATAFORMAS } from "./catalogo";

// "Tema" é um gênero ou uma plataforma com página própria.
// As chaves são as mesmas do filtro da página Jogos.
export type TipoDeTema = "genero" | "plataforma";

const listaDe = (tipo: TipoDeTema) =>
  tipo === "genero" ? GENEROS : PLATAFORMAS;

export function idDoTema(tipo: TipoDeTema, chave: unknown): number | null {
  return listaDe(tipo).find((item) => item.chave === chave)?.id ?? null;
}

export function chaveDoTema(tipo: TipoDeTema, id: number | null): string | null {
  return listaDe(tipo).find((item) => item.id === id)?.chave ?? null;
}

export function enderecoDoTema(tipo: TipoDeTema, chave: string): string {
  return `/${tipo === "genero" ? "generos" : "plataformas"}/${chave}`;
}

// Publicações do tema. No gênero entram também as dos jogos daquele gênero;
// na plataforma, só as marcadas com ela (um jogo sai em várias).
export function filtroDoTema(tipo: TipoDeTema, id: number) {
  return tipo === "genero"
    ? { OR: [{ genreId: id }, { game: { genres: { some: { id } } } }] }
    : { platformId: id };
}
