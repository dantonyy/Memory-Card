import { getFormatter, getTranslations } from "next-intl/server";
import {
  destaqueEhGeral,
  JOGO_DO_DESTAQUE,
  lerTipoDeDestaque,
  TIPOS_DE_DESTAQUE,
  UNIDADE_DO_JOGO,
  type TipoDeDestaque,
  type TipoDeJogo,
  type TipoGeral,
} from "@/lib/destaques";
import {
  buscarContasComHistorico,
  calcularNumerosGerais,
} from "@/lib/gacha-geral";
import type { JogoComHistorico } from "@/lib/gacha-regras";
import {
  calcularSorte,
  carregarDadosGacha,
  resumirCinquenta,
} from "@/lib/gacha-resumo-genshin";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { prisma } from "@/lib/prisma";
import { AdicionarDestaques } from "./AdicionarDestaques";

// Destaques fixados abaixo dos números, no cartão lateral do perfil.
// Regra de segurança: card de um jogo só aparece para visitantes se o card
// for público E o histórico daquele jogo também for público. Os cards gerais
// somam, para visitantes, apenas os históricos públicos. O dono vê tudo.
export async function DestaquesDoPerfil({
  pessoaId,
  souEu,
}: {
  pessoaId: string;
  souEu: boolean;
}) {
  const [t, format] = await Promise.all([
    getTranslations("Destaques"),
    getFormatter(),
  ]);

  const [linhas, contas, comHistorico] = await Promise.all([
    prisma.perfilDestaque.findMany({
      where: { userId: pessoaId },
      orderBy: [{ posicao: "asc" }, { id: "asc" }],
      select: { tipo: true, publico: true },
    }),
    // Mesma ordem do resumo de cada jogo: a primeira conta é a mostrada
    prisma.gachaAccount.findMany({
      where: { userId: pessoaId },
      orderBy: [
        { historyImportedAt: { sort: "desc", nulls: "last" } },
        { createdAt: "asc" },
      ],
      select: { id: true, game: true, historyPublic: true },
    }),
    buscarContasComHistorico(pessoaId),
  ]);
  // Título e descrição de cada card: os de jogo usam o nome próprio do jogo
  const tituloDoTipo = (tipo: TipoDeDestaque) =>
    destaqueEhGeral(tipo)
      ? t(`tipos.${tipo}.titulo`)
      : NOME_DO_JOGO[JOGO_DO_DESTAQUE[tipo]];
  const descricaoDoTipo = (tipo: TipoDeDestaque) =>
    destaqueEhGeral(tipo)
      ? t(`tipos.${tipo}.descricao`)
      : t("descricaoDeJogo");
  const contaDoJogo = (jogo: JogoComHistorico) =>
    contas.find((c) => c.game === jogo);

  // Contas que entram na soma geral para quem está olhando
  const contasDaSoma = souEu
    ? comHistorico
    : comHistorico.filter((c) => c.historyPublic);
  const temHistoricoPrivado = comHistorico.some((c) => !c.historyPublic);

  const cardsDeJogo: { tipo: TipoDeJogo; aviso: string | null }[] = [];
  const cardsGerais: { tipo: TipoGeral; aviso: string | null }[] = [];

  for (const linha of linhas) {
    const tipo = lerTipoDeDestaque(linha.tipo);
    // Tipos antigos que saíram do catálogo são ignorados
    if (!tipo) continue;
    if (!souEu && !linha.publico) continue;

    if (destaqueEhGeral(tipo)) {
      if (comHistorico.length === 0) continue;
      if (!souEu && contasDaSoma.length === 0) continue;
      // Só o dono é avisado de que parte da soma fica de fora para os outros
      const aviso = !linha.publico
        ? t("cardPrivado")
        : temHistoricoPrivado
          ? t("somaParcial")
          : null;
      cardsGerais.push({ tipo, aviso: souEu ? aviso : null });
    } else {
      const conta = contaDoJogo(JOGO_DO_DESTAQUE[tipo]);
      // Card de um jogo sem conta não tem o que mostrar
      if (!conta) continue;
      if (!souEu && !conta.historyPublic) continue;
      const aviso = !conta.historyPublic
        ? t("historicoPrivado")
        : !linha.publico
          ? t("cardPrivado")
          : null;
      cardsDeJogo.push({ tipo, aviso: souEu ? aviso : null });
    }
  }

  // Visitante sem nada para ver: não aparece nada
  if (!souEu && cardsDeJogo.length + cardsGerais.length === 0) return null;

  // Números de cada jogo fixado (só calcula o que vai aparecer)
  const jogos = await Promise.all(
    cardsDeJogo.map(async ({ tipo, aviso }) => {
      const jogo = JOGO_DO_DESTAQUE[tipo];
      const conta = contaDoJogo(jogo)!;
      const dados = await carregarDadosGacha(jogo, conta.id);
      // Os três números são do banner de personagem
      const personagem = dados?.estatisticas.porBanner.find(
        (b) => b.tipo === "personagem",
      );
      const sorte = calcularSorte(personagem);
      const { taxa } = resumirCinquenta(personagem);

      const numeros = [
        {
          rotulo: t("pity"),
          valor:
            personagem && personagem.pityMaximoCinco !== null
              ? `${personagem.pityAtualCinco}/${personagem.pityMaximoCinco}`
              : "—",
          cor: "text-primaria",
        },
        // O 50/50 do Honkai depende do banner padrão, que ainda não cadastramos
        ...(jogo !== "HSR"
          ? [
              {
                rotulo: t("cinquenta"),
                valor: taxa === null ? "—" : `${taxa}%`,
                cor: "text-menta",
              },
            ]
          : []),
        {
          rotulo: t(`media.${UNIDADE_DO_JOGO[jogo]}`),
          valor: sorte
            ? format.number(sorte.media, { maximumFractionDigits: 1 })
            : "—",
          cor: "text-nota",
        },
      ];

      return { tipo, aviso, titulo: tituloDoTipo(tipo), numeros };
    }),
  );

  const geral =
    cardsGerais.length > 0 ? await calcularNumerosGerais(contasDaSoma) : null;
  const gerais = cardsGerais.map(({ tipo, aviso }) => ({
    tipo,
    aviso,
    titulo: tituloDoTipo(tipo),
    rotulo: t(`tipos.${tipo}.rotulo`),
    valor: !geral
      ? "—"
      : tipo === "DESEJOS_GERAL"
        ? format.number(geral.total)
        : geral.media === null
          ? "—"
          : format.number(geral.media, { maximumFractionDigits: 1 }),
    cor: tipo === "DESEJOS_GERAL" ? "text-primaria" : "text-nota",
  }));

  // Na janela, os fixados vêm primeiro, na ordem escolhida pela pessoa
  const lugar = (tipo: string) => {
    const indice = linhas.findIndex((l) => l.tipo === tipo);
    return indice === -1 ? linhas.length : indice;
  };
  const opcoes = [...TIPOS_DE_DESTAQUE]
    .sort((a, b) => lugar(a) - lugar(b))
    .map((tipo) => {
      const linha = linhas.find((l) => l.tipo === tipo);
      return {
        tipo,
        titulo: tituloDoTipo(tipo),
        descricao: descricaoDoTipo(tipo),
        ativo: linha !== undefined,
        publico: linha?.publico ?? true,
        disponivel: destaqueEhGeral(tipo)
          ? comHistorico.length > 0
          : contaDoJogo(JOGO_DO_DESTAQUE[tipo]) !== undefined,
        exigencia: destaqueEhGeral(tipo)
          ? t("exigeHistorico")
          : t("exigeJogo", { jogo: tituloDoTipo(tipo) }),
      };
    });

  // flex-wrap mantém a ordem escolhida sem deixar buracos: o card de jogo
  // ocupa a linha toda e um card pequeno sozinho estica
  return (
    <div className="flex flex-wrap gap-2">
      {linhas.map((linha) => {
        const jogo = jogos.find((c) => c.tipo === linha.tipo);
        if (jogo) {
          return (
            <div
              key={jogo.tipo}
              className="relative flex min-w-0 basis-full flex-col gap-2 rounded-2xl border border-luz bg-white/5 px-3 py-3 text-center"
            >
              <span className="px-5 text-sm font-semibold">{jogo.titulo}</span>
              <dl className="flex items-start justify-around gap-2">
                {jogo.numeros.map((numero) => (
                  <div
                    key={numero.rotulo}
                    className="flex min-w-0 flex-1 flex-col-reverse"
                  >
                    <dt className="text-xs text-texto-suave">
                      {numero.rotulo}
                    </dt>
                    <dd
                      className={`font-display text-xl ${numero.cor}`}
                    >
                      {numero.valor}
                    </dd>
                  </div>
                ))}
              </dl>
              {jogo.aviso && <Cadeado aviso={jogo.aviso} />}
            </div>
          );
        }
        const card = gerais.find((c) => c.tipo === linha.tipo);
        if (!card) return null;
        return (
          <div
            key={card.tipo}
            title={card.titulo}
            className="relative flex min-w-[90px] flex-1 flex-col-reverse items-center justify-center rounded-2xl border border-luz bg-white/5 px-2 py-3 text-center"
          >
            <span className="text-xs text-texto-suave">{card.rotulo}</span>
            <span className={`font-display text-xl ${card.cor}`}>
              {card.valor}
            </span>
            {card.aviso && <Cadeado aviso={card.aviso} />}
          </div>
        );
      })}
      {souEu && <AdicionarDestaques opcoes={opcoes} />}
    </div>
  );
}

// Só o dono vê: avisa que o card (ou parte dele) está escondido dos visitantes
function Cadeado({ aviso }: { aviso: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={aviso}
      className="absolute top-2 right-2 text-destaque"
    >
      <title>{aviso}</title>
      <rect x="4" y="11" width="16" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </svg>
  );
}
