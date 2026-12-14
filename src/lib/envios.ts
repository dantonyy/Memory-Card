export const TIPOS_DE_ENVIO = ["BUG", "SUGGESTION", "TIP"] as const;
export type TipoDeEnvio = (typeof TIPOS_DE_ENVIO)[number];

export const ANDAMENTOS = ["NEW", "REVIEWING", "DONE", "DECLINED"] as const;
export type Andamento = (typeof ANDAMENTOS)[number];

export const TAMANHO_DO_ENVIO = 1500;
export const TAMANHO_DA_PAGINA = 200;
export const TAMANHO_DA_RESPOSTA = 800;
export const ENVIOS_POR_HORA = 5;
export const TAMANHO_DA_VERSAO_DO_ENVIO = 20;
