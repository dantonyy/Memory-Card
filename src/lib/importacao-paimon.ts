// Importa o histórico de desejos do Genshin a partir do JSON de dados locais do
// paimon.moe. Só traz o que for MAIS ANTIGO que o primeiro desejo já guardado em
// cada banner (o que veio da API da HoYoverse tem prioridade e nunca duplica).
import { chaveDoNome } from "./gacha-regras";
import { itemIdPeloNome } from "./hoyo-historico";
import { prisma } from "./prisma";

const LIMITE_DE_DESEJOS = 60_000;
const TAMANHO_DO_LOTE = 1000;

// Ids reais da HoYoverse: segundos * 1e9 + um contador pequeno (menor que 1e6).
// Os sintéticos ficam em segundos * 1e9 + 9e8 + contador: faixa que não colide.
const BILHAO = BigInt(1000000000);
const BASE_SINTETICA = BigInt(900000000);

export type ErroDoArquivo =
  | "arquivo-invalido"
  | "conta-nao-encontrada"
  | "uid-nao-confere"
  | "servidor-desconhecido"
  | "itens-desconhecidos";

export type ResultadoDoArquivo =
  | {
      ok: true;
      simulacao: boolean;
      lidos: number;
      novos: number;
      jaCobertos: number;
      porBanner: { banner: string; novos: number }[];
      maisAntigo: Date | null;
      maisNovo: Date | null;
      deslocamento: number;
    }
  | { ok: false; erro: ErroDoArquivo; detalhe?: string };

// Trecho do nome da chave do paimon -> código de banner (uigf_gacha_type)
function codigoDoBanner(trecho: string): string | null {
  if (trecho.includes("character")) return "301";
  if (trecho.includes("weapon")) return "302";
  if (trecho.includes("standard")) return "200";
  if (trecho.includes("beginner")) return "100";
  if (trecho.includes("chronicle")) return "500";
  return null;
}

// Servidores do Genshin têm horário fixo (sem horário de verão)
function deslocamentoDoServidor(texto: unknown): number | null {
  const t = String(texto ?? "")
    .trim()
    .toLowerCase();
  if (["na", "america", "os_usa", "usa"].includes(t)) return -5;
  if (["eu", "europe", "os_euro"].includes(t)) return 1;
  if (
    ["asia", "os_asia", "os_cht", "cht", "taiwan"].includes(t) ||
    t.startsWith("tw")
  ) {
    return 8;
  }
  return null;
}

// "2021-03-08 09:38:53" -> ms, tratando o relógio como se fosse UTC
function relogioEmMs(valor: unknown): number | null {
  if (typeof valor !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(
    valor.trim(),
  );
  if (!m) return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

type Registro = { slug: string; nameKey: string; relogio: number };

function lerRegistros(valor: unknown): Registro[] {
  const pulls = (valor as { pulls?: unknown } | null)?.pulls;
  if (!Array.isArray(pulls)) return [];
  const registros: Registro[] = [];
  for (const bruto of pulls) {
    const p = (bruto ?? {}) as Record<string, unknown>;
    const slug = typeof p.id === "string" ? p.id : "";
    const relogio = relogioEmMs(p.time);
    if (!slug || relogio === null) continue;
    registros.push({
      slug,
      nameKey: chaveDoNome(slug.replace(/_/g, " ")),
      relogio,
    });
  }
  return registros;
}

function chaveDoPaimon(prefixo: string, base: string): string {
  return prefixo === "" ? base : `${prefixo}-${base}`;
}

export async function importarArquivoPaimon(entrada: {
  userId: string;
  accountId: number;
  texto: string;
  simular: boolean;
}): Promise<ResultadoDoArquivo> {
  // 1) O arquivo
  let arquivo: Record<string, unknown>;
  try {
    const lido: unknown = JSON.parse(entrada.texto);
    if (lido === null || typeof lido !== "object" || Array.isArray(lido)) {
      return { ok: false, erro: "arquivo-invalido" };
    }
    arquivo = lido as Record<string, unknown>;
  } catch {
    return { ok: false, erro: "arquivo-invalido" };
  }

  // 2) A conta (precisa ser da pessoa e ser de Genshin)
  const conta = await prisma.gachaAccount.findFirst({
    where: { id: entrada.accountId, userId: entrada.userId, game: "GENSHIN" },
    select: { id: true, uid: true, region: true },
  });
  if (!conta) return { ok: false, erro: "conta-nao-encontrada" };

  // 3) Banners de cada conta do paimon ("" = principal, "account2", ...)
  const grupos = new Map<string, Map<string, Registro[]>>();
  let total = 0;
  for (const [chave, valor] of Object.entries(arquivo)) {
    const m = /^(?:(account\d+)-)?wish-counter-(.+)$/.exec(chave);
    if (!m) continue;
    const codigo = codigoDoBanner(m[2]);
    if (!codigo) continue;
    const registros = lerRegistros(valor);
    total += registros.length;
    if (total > LIMITE_DE_DESEJOS) {
      return { ok: false, erro: "arquivo-invalido", detalhe: "desejos demais" };
    }
    const prefixo = m[1] ?? "";
    const doGrupo = grupos.get(prefixo) ?? new Map<string, Registro[]>();
    doGrupo.set(codigo, [...(doGrupo.get(codigo) ?? []), ...registros]);
    grupos.set(prefixo, doGrupo);
  }

  // 4) A conta do arquivo precisa ter o MESMO UID (comparado como texto)
  const prefixo = [...grupos.keys()].find(
    (p) =>
      String(arquivo[chaveDoPaimon(p, "wish-uid")] ?? "").trim() === conta.uid,
  );
  if (prefixo === undefined) return { ok: false, erro: "uid-nao-confere" };
  const banners = grupos.get(prefixo)!;

  // 5) Fuso: o servidor da conta; se não reconhecermos, o do arquivo
  const deslocamento =
    deslocamentoDoServidor(conta.region) ??
    deslocamentoDoServidor(arquivo[chaveDoPaimon(prefixo, "server")]);
  if (deslocamento === null) {
    return {
      ok: false,
      erro: "servidor-desconhecido",
      detalhe: conta.region ?? "",
    };
  }
  const msDoFuso = deslocamento * 3_600_000;

  // 6) Só entra o que for mais antigo que o primeiro desejo já guardado no banner
  const minimos = await prisma.gachaPull.groupBy({
    by: ["bannerType"],
    where: { accountId: conta.id },
    _min: { pulledAt: true },
  });
  const maisAntigoDoBanco = new Map<string, number>();
  for (const linha of minimos) {
    const quando = linha._min.pulledAt?.getTime();
    if (quando === undefined) continue;
    // O banner de personagens tem dois códigos (301 e 400)
    const codigo = linha.bannerType === "400" ? "301" : linha.bannerType;
    const atual = maisAntigoDoBanco.get(codigo);
    maisAntigoDoBanco.set(
      codigo,
      atual === undefined ? quando : Math.min(atual, quando),
    );
  }

  const aImportar: {
    codigo: string;
    registro: Registro;
    indice: number;
    utc: number;
  }[] = [];
  let jaCobertos = 0;
  let lidos = 0;
  for (const [codigo, registros] of banners) {
    const limite = maisAntigoDoBanco.get(codigo) ?? Number.POSITIVE_INFINITY;
    registros.forEach((registro, indice) => {
      lidos += 1;
      const utc = registro.relogio - msDoFuso;
      if (utc < limite) aImportar.push({ codigo, registro, indice, utc });
      else jaCobertos += 1;
    });
  }

  // 7) Cada item a importar precisa estar no catálogo (nome, tipo e raridade)
  const catalogo = new Map(
    (
      await prisma.gachaItem.findMany({
        where: { game: "GENSHIN" },
        select: { nameKey: true, name: true, itemType: true, rarity: true },
      })
    ).map((item) => [item.nameKey, item]),
  );
  const desconhecidos = new Set<string>();
  for (const { registro } of aImportar) {
    if (!catalogo.has(registro.nameKey)) desconhecidos.add(registro.slug);
  }
  if (desconhecidos.size > 0) {
    return {
      ok: false,
      erro: "itens-desconhecidos",
      detalhe: [...desconhecidos].slice(0, 10).join(", "),
    };
  }

  // 8) Ordem cronológica (empate: banner e posição no arquivo) e id sintético
  aImportar.sort(
    (a, b) =>
      a.utc - b.utc || a.codigo.localeCompare(b.codigo) || a.indice - b.indice,
  );
  const contadorPorSegundo = new Map<number, number>();
  const dados = aImportar.map(({ codigo, registro, utc }) => {
    const item = catalogo.get(registro.nameKey)!;
    const segundo = Math.floor(utc / 1000);
    const contador = contadorPorSegundo.get(segundo) ?? 0;
    contadorPorSegundo.set(segundo, contador + 1);
    return {
      accountId: conta.id,
      recordId: BigInt(segundo) * BILHAO + BASE_SINTETICA + BigInt(contador),
      bannerType: codigo,
      itemId: itemIdPeloNome(item.name),
      name: item.name,
      itemType: item.itemType,
      rarity: item.rarity,
      pulledAt: new Date(utc),
    };
  });

  const porBanner = [...banners.keys()].map((banner) => ({
    banner,
    novos: aImportar.filter((i) => i.codigo === banner).length,
  }));
  const resumo = {
    ok: true as const,
    simulacao: entrada.simular,
    lidos,
    novos: dados.length,
    jaCobertos,
    porBanner,
    maisAntigo: dados.length > 0 ? dados[0].pulledAt : null,
    maisNovo: dados.length > 0 ? dados[dados.length - 1].pulledAt : null,
    deslocamento,
  };
  if (entrada.simular || dados.length === 0) return resumo;

  // 9) Grava tudo numa transação: ou entra tudo, ou nada
  await prisma.$transaction(
    async (tx) => {
      for (let i = 0; i < dados.length; i += TAMANHO_DO_LOTE) {
        await tx.gachaPull.createMany({
          data: dados.slice(i, i + TAMANHO_DO_LOTE),
          skipDuplicates: true,
        });
      }
      await tx.gachaAccount.update({
        where: { id: conta.id },
        data: { historyImportedAt: new Date() },
      });
    },
    { timeout: 60_000 },
  );

  return resumo;
}
