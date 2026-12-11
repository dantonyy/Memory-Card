import { getTranslations } from "next-intl/server";
import {
  definirVisibilidadeDaConexao,
  type AlvoDeVisibilidade,
} from "@/lib/acoes-visibilidade";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { buscarContasGacha } from "@/lib/gacha-perfil";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { CadeadoDePrivacidade } from "./CadeadoDePrivacidade";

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
      select: { showDiscordOnProfile: true },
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

  return (
    <section
      aria-labelledby="visibilidade-titulo"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="visibilidade-titulo"
          className="font-display text-xl font-semibold"
        >
          {t("visibilidadeTitulo")}
        </h2>
        <p className="text-sm text-texto-suave">{t("visibilidadeAjuda")}</p>
      </div>

      <ul className="grid gap-2 md:grid-cols-2">
        {itens.map((item) => (
          <li
            key={item.chave}
            className="flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-xl bg-cartao-2 px-3 py-2"
          >
            <span className="min-w-0 text-sm font-semibold">{item.rotulo}</span>
            <CadeadoDePrivacidade
              publico={item.visivel}
              acao={definirVisibilidadeDaConexao.bind(null, item.alvo)}
              rotulo={item.rotulo}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
