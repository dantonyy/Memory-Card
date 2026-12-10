import { getFormatter, getTranslations } from "next-intl/server";
import {
  destaqueDependeDoGenshin,
  lerTipoDeDestaque,
  TIPOS_DE_DESTAQUE,
  type TipoDeDestaque,
} from "@/lib/destaques";
import {
  calcularSorte,
  carregarDadosDoGenshin,
  resumirCinquenta,
} from "@/lib/gacha-resumo-genshin";
import { prisma } from "@/lib/prisma";
import { AdicionarDestaques } from "./AdicionarDestaques";

// Quadradinhos fixados ao lado dos números da biblioteca, no cabeçalho do perfil.
// Regra de segurança: card de Genshin só aparece para visitantes se o card
// for público E o histórico de Genshin também for público. O dono vê tudo.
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

  const [linhas, conta] = await Promise.all([
    prisma.perfilDestaque.findMany({
      where: { userId: pessoaId },
      orderBy: [{ posicao: "asc" }, { id: "asc" }],
      select: { tipo: true, publico: true },
    }),
    // Mesma escolha de conta do resumo de Genshin
    prisma.gachaAccount.findFirst({
      where: { userId: pessoaId, game: "GENSHIN" },
      orderBy: [
        { historyImportedAt: { sort: "desc", nulls: "last" } },
        { createdAt: "asc" },
      ],
      select: { id: true, historyPublic: true },
    }),
  ]);

  const textos = {
    PITY_GENSHIN: {
      titulo: t("tipos.PITY_GENSHIN.titulo"),
      descricao: t("tipos.PITY_GENSHIN.descricao"),
      rotulo: t("tipos.PITY_GENSHIN.rotulo"),
    },
    CINQUENTA_GENSHIN: {
      titulo: t("tipos.CINQUENTA_GENSHIN.titulo"),
      descricao: t("tipos.CINQUENTA_GENSHIN.descricao"),
      rotulo: t("tipos.CINQUENTA_GENSHIN.rotulo"),
    },
    SORTE_GENSHIN: {
      titulo: t("tipos.SORTE_GENSHIN.titulo"),
      descricao: t("tipos.SORTE_GENSHIN.descricao"),
      rotulo: t("tipos.SORTE_GENSHIN.rotulo"),
    },
  } satisfies Record<
    TipoDeDestaque,
    { titulo: string; descricao: string; rotulo: string }
  >;

  const cards = linhas.flatMap((linha) => {
    const tipo = lerTipoDeDestaque(linha.tipo);
    if (!tipo) return [];
    const genshin = destaqueDependeDoGenshin(tipo);
    // Card de Genshin sem conta de Genshin não tem o que mostrar
    if (genshin && !conta) return [];
    const historicoPrivado = genshin && conta !== null && !conta.historyPublic;
    const visivel = linha.publico && !historicoPrivado;
    if (!souEu && !visivel) return [];
    return [{ tipo, publico: linha.publico, historicoPrivado }];
  });

  // Visitante sem nada para ver: não aparece nada
  if (!souEu && cards.length === 0) return null;

  // Números do Genshin (só calcula se há algum card para mostrar)
  const resumo = cards.length > 0 && conta ? await carregarDadosDoGenshin(conta.id) : null;
  const personagem = resumo?.estatisticas.porBanner.find(
    (b) => b.tipo === "personagem",
  );
  const sorte = calcularSorte(personagem);
  const { taxa } = resumirCinquenta(personagem);

  const valores: Record<TipoDeDestaque, { valor: string; cor: string }> = {
    PITY_GENSHIN: {
      valor:
        personagem && personagem.pityMaximoCinco !== null
          ? `${personagem.pityAtualCinco}/${personagem.pityMaximoCinco}`
          : "—",
      cor: "text-primaria",
    },
    CINQUENTA_GENSHIN: {
      valor: taxa === null ? "—" : `${taxa}%`,
      cor: "text-menta",
    },
    SORTE_GENSHIN: {
      valor: sorte
        ? format.number(sorte.media, { maximumFractionDigits: 1 })
        : "—",
      cor: "text-nota",
    },
  };

  const opcoes = TIPOS_DE_DESTAQUE.map((tipo) => {
    const linha = linhas.find((l) => l.tipo === tipo);
    return {
      tipo,
      titulo: textos[tipo].titulo,
      descricao: textos[tipo].descricao,
      ativo: linha !== undefined,
      publico: linha?.publico ?? true,
      disponivel: !destaqueDependeDoGenshin(tipo) || conta !== null,
    };
  });

  return (
    <div className="grid grid-cols-3 gap-3 md:flex md:flex-wrap">
      {cards.map((card) => (
        <div
          key={card.tipo}
          title={textos[card.tipo].titulo}
          className="relative flex flex-col-reverse items-center rounded-2xl bg-cartao-2 px-4 py-3 text-center md:min-w-[110px] md:items-start md:text-left"
        >
          <span className="text-xs text-texto-suave">
            {textos[card.tipo].rotulo}
          </span>
          <span
            className={`font-display text-2xl font-bold ${valores[card.tipo].cor}`}
          >
            {valores[card.tipo].valor}
          </span>
          {/* Só o dono vê este aviso: o card está escondido dos visitantes */}
          {souEu && (!card.publico || card.historicoPrivado) && (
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
              aria-label={
                card.historicoPrivado ? t("historicoPrivado") : t("cardPrivado")
              }
              className="absolute top-2 right-2 text-destaque"
            >
              <title>
                {card.historicoPrivado
                  ? t("historicoPrivado")
                  : t("cardPrivado")}
              </title>
              <rect x="4" y="11" width="16" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 018 0v3" />
            </svg>
          )}
        </div>
      ))}
      {souEu && <AdicionarDestaques opcoes={opcoes} />}
    </div>
  );
}
