// Busca o histórico de desejos do Genshin (servidor global) na API da HoYoverse,
// usando a chave temporária do link que o jogo gera.
//
// - O endereço da API é FIXO: nunca se usa uma URL vinda da pessoa.
// - A chave nunca é registrada: nenhum erro ou log deste arquivo inclui a URL.
// - Os registros viram um arquivo UIGF em memória e passam pelo mesmo leitor
//   (lerUigf) dos arquivos importados, então a validação é uma só.
// - Incremental: o histórico vem do mais novo para o mais antigo e os ids crescem
//   com o tempo. Com o maior id já conhecido, a busca para na primeira página que
//   chega a ele.

import type { ParametrosDoHistorico } from "./hoyo-link";
import { lerUigf, type ContaImportada } from "./uigf";

const HOST_DA_API = "public-operation-hk4e-sg.hoyoverse.com";
const CAMINHO_DA_API = "/gacha_info/api/getGachaLog";

// 400 (banner de personagem 2) é juntado ao 301 ao final, como no UIGF
const BANNERS = ["100", "200", "301", "302", "400", "500"];

const TAMANHO_DA_PAGINA = 20;
const PAUSA_ENTRE_PAGINAS_MS = 500;
const PAUSA_APOS_LIMITE_MS = 3000;
const TENTATIVAS_POR_PAGINA = 3;
const MAXIMO_DE_PAGINAS_POR_BANNER = 2000;
const TEMPO_LIMITE_DA_REQUISICAO_MS = 20_000;

// Nomes sempre em inglês, para o mesmo item ter o mesmo nome em qualquer idioma
const IDIOMA_DOS_NOMES = "en-us";

const USER_AGENT =
  "MemoryCard/0.1 (projeto pessoal; github.com/dantonyy/Memory-Card)";

// Fuso fixo de cada servidor do Genshin (não tem horário de verão)
const FUSO_DO_SERVIDOR: Record<string, number> = {
  os_usa: -5,
  os_euro: 1,
  os_asia: 8,
  os_cht: 8,
};

export type ErroDoHistorico =
  | "chave-expirada" // a chave dura 24 h: abra o histórico no jogo de novo
  | "chave-invalida"
  | "servidor-desconhecido"
  | "limite" // a HoYoverse limitou as consultas
  | "indisponivel" // rede, tempo esgotado ou erro HTTP
  | "resposta-invalida" // respondeu, mas fora do formato esperado
  | "sem-pulls";

export type ProgressoDoHistorico = {
  banner: string;
  paginas: number;
  // Total acumulado de pulls novos já lidos (todos os banners)
  pulls: number;
  // true quando este banner terminou
  concluido: boolean;
};

export type ResultadoDoHistorico =
  | { ok: true; conta: ContaImportada }
  | { ok: false; erro: ErroDoHistorico; retcode?: number };

type Pagina =
  | { ok: true; lista: Record<string, unknown>[] }
  | { ok: false; erro: ErroDoHistorico; retcode?: number };

function objeto(valor: unknown): Record<string, unknown> | null {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

function pausar(ms: number) {
  return new Promise<void>((resolver) => setTimeout(resolver, ms));
}

// A API do Genshin devolve item_id vazio: só manda o nome (em inglês).
// Então a identificação do item vira uma chave estável derivada do nome,
// por exemplo "Raven Bow" -> "nome_raven-bow". Os importadores de arquivo
// (paimon.moe, UIGF) usam a mesma regra, para o mesmo item nunca virar dois.
export function itemIdPeloNome(nome: string): string {
  const chave = nome
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 55);
  return chave === "" ? "" : `nome_${chave}`;
}

function identificarItem(registro: Record<string, unknown>): string {
  const idOficial = String(registro.item_id ?? "").trim();
  if (idOficial !== "") return idOficial;

  const nome = typeof registro.name === "string" ? registro.name : "";
  return itemIdPeloNome(nome);
}

async function buscarPagina(
  parametros: ParametrosDoHistorico,
  banner: string,
  fimId: string,
): Promise<Pagina> {
  const consulta = [
    `authkey_ver=${parametros.authkeyVer}`,
    `sign_type=${parametros.signType}`,
    `auth_appid=${parametros.authAppid}`,
    `lang=${IDIOMA_DOS_NOMES}`,
    `region=${parametros.region}`,
    `game_biz=${parametros.gameBiz}`,
    `gacha_type=${banner}`,
    "page=1",
    `size=${TAMANHO_DA_PAGINA}`,
    `end_id=${fimId}`,
    `authkey=${parametros.authkey}`,
  ].join("&");
  const url = `https://${HOST_DA_API}${CAMINHO_DA_API}?${consulta}`;

  for (let tentativa = 1; tentativa <= TENTATIVAS_POR_PAGINA; tentativa++) {
    let corpo: unknown;
    try {
      const resposta = await fetch(url, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(TEMPO_LIMITE_DA_REQUISICAO_MS),
        cache: "no-store",
      });
      if (!resposta.ok) return { ok: false, erro: "indisponivel" };
      corpo = await resposta.json();
    } catch {
      // De propósito sem detalhes: o erro original pode conter a URL (e a chave)
      return { ok: false, erro: "indisponivel" };
    }

    const raiz = objeto(corpo);
    const retcode = typeof raiz?.retcode === "number" ? raiz.retcode : null;
    const mensagem =
      typeof raiz?.message === "string" ? raiz.message.toLowerCase() : "";
    if (retcode === null) return { ok: false, erro: "resposta-invalida" };

    if (retcode === 0) {
      const lista = objeto(raiz?.data)?.list;
      if (!Array.isArray(lista)) {
        return { ok: false, erro: "resposta-invalida", retcode };
      }
      return {
        ok: true,
        lista: lista.flatMap((item) => {
          const registro = objeto(item);
          return registro ? [registro] : [];
        }),
      };
    }

    if (retcode === -101 || mensagem.includes("timeout")) {
      return { ok: false, erro: "chave-expirada", retcode };
    }
    if (retcode === -110 || mensagem.includes("frequently")) {
      if (tentativa < TENTATIVAS_POR_PAGINA) {
        await pausar(PAUSA_APOS_LIMITE_MS * tentativa);
        continue;
      }
      return { ok: false, erro: "limite", retcode };
    }
    if (retcode === -100) return { ok: false, erro: "chave-invalida", retcode };

    return { ok: false, erro: "resposta-invalida", retcode };
  }

  return { ok: false, erro: "limite" };
}

export async function buscarHistoricoGenshin(
  parametros: ParametrosDoHistorico,
  aoProgredir?: (progresso: ProgressoDoHistorico) => void,
  // Maior id de desejo que a conta já tem: só o que for mais novo é trazido
  idMaximoConhecido?: bigint | null,
): Promise<ResultadoDoHistorico> {
  const fuso = FUSO_DO_SERVIDOR[parametros.region];
  if (fuso === undefined) return { ok: false, erro: "servidor-desconhecido" };

  const registros: Record<string, unknown>[] = [];
  let uid: string | null = null;

  for (const banner of BANNERS) {
    let fimId = "0";
    let paginas = 0;

    while (paginas < MAXIMO_DE_PAGINAS_POR_BANNER) {
      const pagina = await buscarPagina(parametros, banner, fimId);
      if (!pagina.ok) return pagina;
      if (pagina.lista.length === 0) break;

      paginas++;
      let chegouAoConhecido = false;
      for (const registro of pagina.lista) {
        const doRegistro = String(registro.uid ?? "");
        if (uid === null) uid = doRegistro;
        // Todos os pulls têm de ser da mesma conta
        if (doRegistro !== uid) return { ok: false, erro: "resposta-invalida" };

        const textoDoId = registro.id;
        if (typeof textoDoId !== "string" || !/^\d{1,19}$/.test(textoDoId)) {
          return { ok: false, erro: "resposta-invalida" };
        }
        if (
          idMaximoConhecido !== null &&
          idMaximoConhecido !== undefined &&
          BigInt(textoDoId) <= idMaximoConhecido
        ) {
          // Daqui para trás é tudo conhecido (os ids crescem com o tempo)
          chegouAoConhecido = true;
          continue;
        }
        registros.push(registro);
      }

      aoProgredir?.({
        banner,
        paginas,
        pulls: registros.length,
        concluido: false,
      });
      if (chegouAoConhecido) break;

      const ultimoId = pagina.lista[pagina.lista.length - 1].id;
      if (typeof ultimoId !== "string" || ultimoId === fimId) {
        return { ok: false, erro: "resposta-invalida" };
      }
      fimId = ultimoId;
      await pausar(PAUSA_ENTRE_PAGINAS_MS);
    }

    aoProgredir?.({
      banner,
      paginas,
      pulls: registros.length,
      concluido: true,
    });
  }

  // Nenhum registro em nenhum banner: conta sem histórico
  if (uid === null) return { ok: false, erro: "sem-pulls" };

  // Havia registros, mas todos já conhecidos: nada novo, e isso não é erro
  if (registros.length === 0) {
    return {
      ok: true,
      conta: {
        game: "GENSHIN",
        uid,
        pulls: [],
        descartados: { semRaridade: 0, invalidos: 0, repetidos: 0 },
      },
    };
  }

  // Monta um arquivo UIGF em memória e usa o mesmo leitor dos arquivos
  const arquivo = {
    info: {
      export_timestamp: Math.floor(Date.now() / 1000),
      export_app: "MemoryCard",
      export_app_version: "0.1",
      version: "v4.0",
    },
    hk4e: [
      {
        uid,
        timezone: fuso,
        list: registros.map((registro) => ({
          ...registro,
          item_id: identificarItem(registro),
          uigf_gacha_type:
            registro.gacha_type === "400" ? "301" : registro.gacha_type,
        })),
      },
    ],
  };

  const lido = lerUigf(JSON.stringify(arquivo));
  if (!lido.ok || lido.contas.length !== 1) {
    return { ok: false, erro: "resposta-invalida" };
  }

  return { ok: true, conta: lido.contas[0] };
}
