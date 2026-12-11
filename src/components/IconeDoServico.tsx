type Servico = "discord" | "steam";
type Forma = "simbolo" | "logo";

// Arquivos oficiais em public/logos/<servico>/. A extensão e as cores disponíveis
// variam por serviço (Discord: SVG em 4 cores; Steam: PNG preto e branco).
const EXTENSAO: Record<Servico, string> = { discord: "svg", steam: "png" };

function caminho(servico: Servico, forma: Forma, cor: string) {
  return `/logos/${servico}/${forma}-${cor}.${EXTENSAO[servico]}`;
}

/**
 * Logo de um serviço conectado (Discord, Steam).
 * - Por padrão troca sozinho conforme o tema (escuro usa a versão branca, claro a preta;
 *   o símbolo do Discord é azul nos dois).
 * - branco: sempre a versão branca, para usar sobre botões coloridos.
 * A altura é em pixels; a largura segue a proporção do logo.
 */
export function IconeDoServico({
  servico,
  forma = "simbolo",
  altura = 24,
  branco = false,
  rotulo,
  className = "",
}: {
  servico: Servico;
  forma?: Forma;
  altura?: number;
  branco?: boolean;
  // Texto alternativo; sem ele o logo é decorativo (o nome já aparece em texto ao lado)
  rotulo?: string;
  className?: string;
}) {
  const alt = rotulo ?? "";
  const estilo = { height: altura, width: "auto" } as const;
  const comum = {
    alt,
    "aria-hidden": rotulo ? undefined : true,
    style: estilo,
    draggable: false,
  } as const;

  // Sempre branco, ou símbolo azul do Discord: uma imagem só, igual nos dois temas
  if (branco || (servico === "discord" && forma === "simbolo")) {
    const cor = branco ? "branco" : "azul";
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={caminho(servico, forma, cor)}
        className={`shrink-0 ${className}`}
        {...comum}
      />
    );
  }

  // Duas imagens e o CSS mostra a certa: o tema claro mostra a preta, o escuro a branca
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={caminho(servico, forma, "preto")}
        className={`shrink-0 dark:hidden ${className}`}
        {...comum}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={caminho(servico, forma, "branco")}
        className={`hidden shrink-0 dark:block ${className}`}
        {...comum}
      />
    </>
  );
}
