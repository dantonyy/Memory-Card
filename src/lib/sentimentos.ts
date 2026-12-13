// Opções da janela "Compartilhar". O servidor só aceita o que está nestas listas.
export const COMECOS_DE_FRASE = [
  "SENTINDO",
  "ESPERANDO",
  "ACHANDO",
  "PENSANDO",
] as const;

export const EMOJIS_DE_SENTIMENTO = [
  "🤩",
  "👀",
  "🥹",
  "😌",
  "🔥",
  "🏆",
  "😭",
  "😮‍💨",
  "😵",
  "😤",
  "😴",
  "🤷",
] as const;

export const TAMANHO_DO_SENTIMENTO = 40;
export const TAMANHO_DO_COMENTARIO = 280;

// Nome do evento que abre a janela. A janela fica no layout, então continua na
// tela mesmo que o botão que a chamou seja redesenhado ou suma da lista.
export const EVENTO_COMPARTILHAR = "compartilhar-atividade";

export type PedidoDeCompartilhar = {
  atividadeId: number;
  jogo: string;
  status: string;
  // Falso quando a pessoa desligou "Mostrar minha atividade": só pergunta a data
  podeCompartilhar: boolean;
};

// Status em que faz sentido perguntar "quando foi?"
export const STATUS_COM_DATA = ["PLAYING", "PAUSED", "COMPLETED", "DROPPED"];
