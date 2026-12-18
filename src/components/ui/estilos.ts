// Classes compartilhadas do sistema visual (veja "Sistema visual" em docs/design.md).
// Componente novo usa estas peças, sem rounded-* nem h-* soltos.

// Campos de texto, selects e buscas: 44 px de altura, raio de controle
export const classeCampo =
  "h-11 rounded-controle border border-luz bg-vidro px-3 backdrop-blur-md text-sm text-texto outline-none placeholder:text-texto-suave focus-visible:border-primaria focus-visible:ring-2 focus-visible:ring-primaria/30";

// Cartões e painéis
export const classeCartao =
  "rounded-cartao border border-luz bg-vidro p-4 shadow-suave backdrop-blur-xl md:p-5";

// Cartão grande com o canto superior direito quebrado (guia de marca). Não use onde
// há menu suspenso dentro: o corte esconde o que passa da borda.
export const classeCartaoGrande = `${classeCartao} canto-quebrado`;

// Etiquetas que só mostram (não clicam): pílula
export const classeEtiqueta =
  "inline-flex min-h-9 items-center rounded-full bg-cartao-2 px-3 text-sm font-semibold text-texto";
