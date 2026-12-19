import { getTranslations } from "next-intl/server";
import {
  definirVisibilidadeDaConexao,
  type AlvoDeVisibilidade,
} from "@/lib/acoes-visibilidade";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { buscarContasGacha } from "@/lib/gacha-perfil";
import { ordenarPelaLista } from "@/lib/ordem-das-conexoes";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { ListaDeConexoesOrdenavel } from "./ListaDeConexoesOrdenavel";

type Item = {
  chave: string;
  alvo: AlvoDeVisibilidade;
  rotulo: string;
  visivel: boolean;
};

export async function VisibilidadeDasConexoes() {
  const [t, tGacha, sessao] = await Promise.all([
    getTranslations("Conexoes"),
    getTranslations("Gacha"),
    obterSessao(),
  ]);

  // Sem login, a página já mostra o convite para entrar.
  if (!sessao) return null;
  const userId = sessao.user.id;

  const [steam, discord, usuario, contas] = await Promise.all([
    prisma.externalAccount.findUnique({
      where: { userId_provider: { userId, provider: "STEAM" } },
      select: { showOnProfile: true },
    }),
    // Só o id da conta do Discord: nunca lemos os tokens
    prisma.account.findFirst({
      where: { userId, providerId: "discord" },
      select: { id: true },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { showDiscordOnProfile: true, conexoesOrdem: true },
    }),
    buscarContasGacha(userId),
  ]);

  const itens: Item[] = [];

  if (discord) {
    itens.push({
      chave: "discord",
      alvo: { tipo: "discord" },
      rotulo: "Discord",
      visivel: usuario?.showDiscordOnProfile ?? true,
    });
  }

  if (steam) {
    itens.push({
      chave: "steam",
      alvo: { tipo: "steam" },
      rotulo: "Steam",
      visivel: steam.showOnProfile,
    });
  }

  for (const conta of contas) {
    itens.push({
      chave: `gacha-${conta.id}`,
      alvo: { tipo: "gacha", id: conta.id },
      rotulo: `${NOME_DO_JOGO[conta.game]} · ${tGacha("uid", { uid: conta.uid })}`,
      visivel: conta.showOnProfile,
    });
  }

  if (itens.length === 0) return null;

  // Na ordem que a pessoa escolheu (a mesma da lateral do perfil)
  const ordenados = ordenarPelaLista(itens, usuario?.conexoesOrdem ?? []);

  return (
    <section
      aria-labelledby="visibilidade-titulo"
      className="vidro rounded-[20px] border border-luz p-4 md:p-5 flex flex-col gap-3"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="visibilidade-titulo"
          className="text-[11px] font-bold tracking-[.14em] text-texto-suave uppercase"
        >
          {t("visibilidadeTitulo")}
        </h2>
        <p className="text-sm text-texto-suave">{t("visibilidadeAjuda")}</p>
      </div>

      {/* key = conjunto de conexões: se entrar ou sair uma, a lista recomeça do servidor */}
      <ListaDeConexoesOrdenavel
        key={itens
          .map((item) => item.chave)
          .sort()
          .join("|")}
        itens={ordenados.map((item) => ({
          chave: item.chave,
          rotulo: item.rotulo,
          publico: item.visivel,
          acao: definirVisibilidadeDaConexao.bind(null, item.alvo),
        }))}
      />
    </section>
  );
}
