// Busca o histórico de Convocações do Wuthering Waves (servidor global) na API da Kuro
// Games, usando a chave temporária do link que o jogo gera.
//
// - O endereço da API é FIXO: nunca se usa uma URL vinda da pessoa.
// - A chave nunca é registrada: nenhum erro ou log deste arquivo inclui os parâmetros.
// - A API devolve o histórico INTEIRO de cada banner (do mais novo para o mais antigo),
//   sem página e sem id por desejo. Por isso o id de cada desejo é montado aqui:
//   horário + banner + posição dentro do grupo (veja idDoDesejo).
// - Os nomes sempre vêm em inglês, para o mesmo item ter o mesmo nome em qualquer idioma.

import type { ErroDoHistorico, ProgressoDoHistorico } from "./hoyo-historico";
import type { ParametrosDoWuwa } from "./wuwa-link";
import type { PullImportado } from "./uigf";

// Endereços FIXOS da API (o primeiro é o do servidor global; o segundo é reserva)
const HOSTS_DA_API = [
  "gmserver-api.aki-game2.net",
  "gmserver-api.aki-game2.com",
];
const CAMINHO_DA_API = "/gacha/record/query";

// cardPoolType do jogo: 1 Resonator em destaque, 2 arma em destaque, 3 Resonator padrão,
// 4 arma padrão, 5 iniciante, 6 escolha do iniciante, 7 "gratidão".
// Existem até o 13 (jornadas, colaborações), mas ainda não temos as regras deles.
export const BANNERS_DO_WUWA = ["1", "2", "3", "4", "5", "6", "7"];

const TEMPO_LIMITE_DA_REQUISICAO_MS = 20_000;
const TENTATIVAS_POR_CONSULTA = 3;
const PAUSA_ENTRE_CONSULTAS_MS = 400;
const PAUSA_ENTRE_TENTATIVAS_MS = 1500;
const IDIOMA_DOS_NOMES = "en";
// Um grupo (decena) tem 10 desejos; sobra folga para o id caber em 2 dígitos
const MAXIMO_POR_GRUPO = 99;

const USER_AGENT =
  "MemoryCard/0.1 (projeto pessoal; github.com/dantonyy/Memory-Card)";

// Como o jogo chama o item; no Memory Card fica "Character" e "Weapon", iguais aos outros jogos
const TIPO_DO_ITEM: Record<string, string> = {
  Resonator: "Character",
  Weapon: "Weapon",
  // Caso a API ignore o idioma pedido e responda em português
  Ressonante: "Character",
  Arma: "Weapon",
};

export type ResultadoDoWuwa =
  | { ok: true; uid: string; pulls: PullImportado[] }
  | { ok: false; erro: ErroDoHistorico };

// O horário do histórico é o do servidor da conta. Fuso fixo, sem horário de verão.
// O servidor vem do cartão da conta no Memory Card (a pessoa escolhe ao criar).
const FUSOS_POR_SERVIDOR: Record<string, number> = {
  america: -5,
  americas: -5,
  usa: -5,
  us: -5,
  na: -5,
  northamerica: -5,
  europe: 1,
  eu: 1,
  eur: 1,
  europa: 1,
  asia: 8,
  sea: 8,
  hmt: 8,
  sar: 8,
  hk: 8,
  tw: 8,
  southeastasia: 8,
};

export function fusoDoServidor(servidor: string | null): number | null {
  if (!servidor) return null;
  const chave = servidor
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  return FUSOS_POR_SERVIDOR[chave] ?? null;
}

function objeto(valor: unknown): Record<string, unknown> | null {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

function pausar(ms: number) {
  return new Promise<void>((resolver) => setTimeout(resolver, ms));
}

// "AAAA-MM-DD HH:MM:SS" no horário do servidor -> instante em UTC
function lerHorario(texto: unknown, fusoEmHoras: number): Date | null {
  if (typeof texto !== "string") return null;
  const partes = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(
    texto,
  );
  if (!partes) return null;

  const [ano, mes, dia, hora, minuto, segundo] = partes.slice(1).map(Number);
  if (hora > 23 || minuto > 59 || segundo > 59) return null;

  const local = Date.UTC(ano, mes - 1, dia, hora, minuto, segundo);
  const conferido = new Date(local);
  // Rejeita datas que o JavaScript "corrigiria" sozinho (ex.: 31 de fevereiro)
  if (
    conferido.getUTCFullYear() !== ano ||
    conferido.getUTCMonth() !== mes - 1 ||
    conferido.getUTCDate() !== dia
  ) {
    return null;
  }
  return new Date(local - fusoEmHoras * 3_600_000);
}

// A API não manda id por desejo, e os 10 de uma decena têm o mesmo horário.
// O id é: segundos (UTC) * 10000 + banner * 100 + (99 - posição no grupo).
// A posição é contada a partir do mais novo do grupo, que é a ponta que nunca muda
// (a API pode cortar o histórico antigo, mas nunca o recente). Assim o mesmo desejo
// tem sempre o mesmo id, em qualquer importação, e a ordem dentro do grupo é a real.
export function idDoDesejo(segundos: number, banner: number, posicao: number): bigint {
  return (
    BigInt(segundos) * BigInt(10_000) +
    BigInt(banner * 100 + (MAXIMO_POR_GRUPO - posicao))
  );
}

type Consulta =
  | { ok: true; lista: unknown[] }
  | { ok: false; erro: ErroDoHistorico };

async function consultarBanner(
  host: string,
  parametros: ParametrosDoWuwa,
  banner: string,
): Promise<Consulta> {
  const corpo = JSON.stringify({
    playerId: parametros.playerId,
    cardPoolId: parametros.cardPoolId,
    cardPoolType: banner,
    serverId: parametros.serverId,
    languageCode: IDIOMA_DOS_NOMES,
    recordId: parametros.recordId,
  });

  for (let tentativa = 1; tentativa <= TENTATIVAS_POR_CONSULTA; tentativa++) {
    let resposta: unknown;
    try {
      const retorno = await fetch(`https://${host}${CAMINHO_DA_API}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": USER_AGENT,
        },
        body: corpo,
        signal: AbortSignal.timeout(TEMPO_LIMITE_DA_REQUISICAO_MS),
        cache: "no-store",
      });
      if (!retorno.ok) {
        if (tentativa < TENTATIVAS_POR_CONSULTA) {
          await pausar(PAUSA_ENTRE_TENTATIVAS_MS * tentativa);
          continue;
        }
        return { ok: false, erro: "indisponivel" };
      }
      resposta = await retorno.json();
    } catch {
      // De propósito sem detalhes: o erro original pode trazer a chave
      if (tentativa < TENTATIVAS_POR_CONSULTA) {
        await pausar(PAUSA_ENTRE_TENTATIVAS_MS * tentativa);
        continue;
      }
      return { ok: false, erro: "indisponivel" };
    }

    const raiz = objeto(resposta);
    const codigo = typeof raiz?.code === "number" ? raiz.code : null;
    if (codigo === null) return { ok: false, erro: "resposta-invalida" };
    // Qualquer código diferente de 0 significa que o servidor recusou o link; o motivo
    // mais comum é o link ter vencido (abrir o histórico no jogo gera um novo)
    if (codigo !== 0) return { ok: false, erro: "chave-expirada" };

    // Banner sem desejos: a API responde sucesso com a lista vazia ou nula
    const dados = raiz?.data;
    if (dados === null || dados === undefined) return { ok: true, lista: [] };
    if (!Array.isArray(dados)) return { ok: false, erro: "resposta-invalida" };
    return { ok: true, lista: dados };
  }

  return { ok: false, erro: "indisponivel" };
}

export async function buscarHistoricoDoWuwa(
  parametros: ParametrosDoWuwa,
  fusoEmHoras: number,
  aoProgredir?: (progresso: ProgressoDoHistorico) => void,
): Promise<ResultadoDoWuwa> {
  const pulls: PullImportado[] = [];
  // O primeiro servidor que responder é usado até o fim
  let host: string | null = null;

  for (const banner of BANNERS_DO_WUWA) {
    let consulta: Consulta = { ok: false, erro: "indisponivel" };
    if (host === null) {
      for (const candidato of HOSTS_DA_API) {
        consulta = await consultarBanner(candidato, parametros, banner);
        // Só troca de servidor quando este não respondeu; se respondeu (mesmo recusando), fica
        if (consulta.ok || consulta.erro !== "indisponivel") {
          host = candidato;
          break;
        }
      }
    } else {
      consulta = await consultarBanner(host, parametros, banner);
    }
    if (!consulta.ok) return consulta;

    // A lista vem do mais novo para o mais antigo
    const desejosPorSegundo = new Map<number, number>();
    for (const item of consulta.lista) {
      const registro = objeto(item);
      if (!registro) return { ok: false, erro: "resposta-invalida" };

      const idDoItem = String(registro.resourceId ?? "").trim();
      const raridade = Number(registro.qualityLevel);
      const nome =
        typeof registro.name === "string"
          ? registro.name.trim().slice(0, 80)
          : "";
      const tipoBruto =
        typeof registro.resourceType === "string"
          ? registro.resourceType.trim()
          : "";
      const horario = lerHorario(registro.time, fusoEmHoras);

      if (
        !/^\d{1,12}$/.test(idDoItem) ||
        !Number.isInteger(raridade) ||
        raridade < 3 ||
        raridade > 5 ||
        nome === "" ||
        !horario
      ) {
        return { ok: false, erro: "resposta-invalida" };
      }

      const segundos = Math.floor(horario.getTime() / 1000);
      const posicao = desejosPorSegundo.get(segundos) ?? 0;
      if (posicao >= MAXIMO_POR_GRUPO) {
        return { ok: false, erro: "resposta-invalida" };
      }
      desejosPorSegundo.set(segundos, posicao + 1);

      pulls.push({
        recordId: idDoDesejo(segundos, Number(banner), posicao),
        bannerType: banner,
        // A API não diz de qual banner específico veio cada desejo
        bannerId: null,
        itemId: idDoItem,
        name: nome,
        itemType: (TIPO_DO_ITEM[tipoBruto] ?? tipoBruto.slice(0, 30)) || null,
        rarity: raridade,
        pulledAt: horario,
      });
    }

    aoProgredir?.({
      banner,
      paginas: 1,
      pulls: pulls.length,
      concluido: true,
    });
    await pausar(PAUSA_ENTRE_CONSULTAS_MS);
  }

  if (pulls.length === 0) return { ok: false, erro: "sem-pulls" };

  // Do mais antigo para o mais novo, como no resto do sistema
  pulls.sort((a, b) =>
    a.recordId < b.recordId ? -1 : a.recordId > b.recordId ? 1 : 0,
  );
  return { ok: true, uid: parametros.playerId, pulls };
}
