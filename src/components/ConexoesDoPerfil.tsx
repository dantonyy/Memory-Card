import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { siDiscord, siSteam } from "simple-icons";
import { Link } from "@/i18n/navigation";
import { buscarCapasDosJogosGacha } from "@/lib/gacha-capas";
import { NOME_DO_JOGO } from "@/lib/gacha-nomes";
import { buscarContasGacha } from "@/lib/gacha-perfil";
import { ordenarPelaLista } from "@/lib/ordem-das-conexoes";
import { prisma } from "@/lib/prisma";
import { IconeDoJogo } from "./IconeDoJogo";
import { ModalDeConexoes } from "./ModalDeConexoes";

// Quantas conexões aparecem na lista; as outras vão para o "Ver todas"
const LIMITE = 5;

type Conexao = {
  chave: string;
  icone: ReactNode;
  // Nome da plataforma (linha pequena, em cima)
  rotulo: string;
  // Usuário ou UID (linha em destaque, embaixo); pode faltar
  valor?: string;
  visivel: boolean;
};

// Ícone de marca (Discord, Steam): o caminho SVG vem do pacote simple-icons
function IconeDeMarca({ caminho }: { caminho: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-cartao-2"
    >
      <svg viewBox="0 0 24 24" className="size-4 fill-current text-texto">
        <path d={caminho} />
      </svg>
    </span>
  );
}

export async function ConexoesDoPerfil({
  pessoaId,
  souEu,
}: {
  pessoaId: string;
  souEu: boolean;
}) {
  const [t, tGacha, steam, discord, usuario, contas, capas] = await Promise.all(
    [
      getTranslations("PerfilPublico"),
      getTranslations("Gacha"),
      prisma.externalAccount.findUnique({
        where: { userId_provider: { userId: pessoaId, provider: "STEAM" } },
        select: { displayName: true, showOnProfile: true },
      }),
      // O Discord é gerenciado pelo Better Auth: lemos só o id, nunca os tokens
      prisma.account.findFirst({
        where: { userId: pessoaId, providerId: "discord" },
        select: { id: true },
      }),
      prisma.user.findUnique({
        where: { id: pessoaId },
        select: {
          discordUsername: true,
          showDiscordOnProfile: true,
          conexoesOrdem: true,
        },
      }),
      buscarContasGacha(pessoaId),
      buscarCapasDosJogosGacha(),
    ],
  );

  const todas: Conexao[] = [];

  if (discord) {
    todas.push({
      chave: "discord",
      icone: <IconeDeMarca caminho={siDiscord.path} />,
      rotulo: "Discord",
      valor: usuario?.discordUsername ?? undefined,
      visivel: usuario?.showDiscordOnProfile ?? true,
    });
  }

  if (steam) {
    todas.push({
      chave: "steam",
      icone: <IconeDeMarca caminho={siSteam.path} />,
      rotulo: "Steam",
      valor: steam.displayName ?? undefined,
      visivel: steam.showOnProfile,
    });
  }

  for (const conta of contas) {
    todas.push({
      chave: `gacha-${conta.id}`,
      icone: (
        <IconeDoJogo
          jogo={conta.game}
          capaId={capas[conta.game]}
          tamanho="mini"
        />
      ),
      rotulo: NOME_DO_JOGO[conta.game],
      valor: tGacha("uid", { uid: conta.uid }),
      visivel: conta.showOnProfile,
    });
  }

  // Visitante só vê as visíveis; o dono vê todas (as ocultas vêm marcadas)
  // A ordem é a que a pessoa escolheu em Gerenciar conexões
  const ordenadas = ordenarPelaLista(todas, usuario?.conexoesOrdem ?? []);
  const mostradas = ordenadas.filter((c) => souEu || c.visivel);
  if (mostradas.length === 0) return null;

  const naLista = mostradas.slice(0, LIMITE);
  const restantes = mostradas.slice(LIMITE);
  const temOculta = souEu && mostradas.some((c) => !c.visivel);

  const linha = (c: Conexao) => (
    <li
      key={c.chave}
      className={`flex min-h-11 items-center gap-3 rounded-2xl border border-white/10 bg-white/[.04] px-3 py-1 ${c.visivel ? "" : "opacity-60"}`}
    >
      {c.icone}
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-[11px] font-semibold tracking-wider text-texto-suave uppercase">
          {c.rotulo}
          {!c.visivel && <> · {t("oculta")}</>}
        </span>
        <span className="truncate text-sm font-semibold">
          {c.valor ?? c.rotulo}
        </span>
      </span>
    </li>
  );

  return (
    <div className="vidro flex flex-col gap-2.5 rounded-[20px] border border-luz p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-[17px]">{t("conexoes")}</h2>
        {souEu && (
          <Link
            href="/configuracoes?secao=conexoes"
            className="text-xs font-bold text-primaria-clara"
          >
            {t("gerenciar")}
          </Link>
        )}
      </div>

      <ul className="flex flex-col gap-2">{naLista.map(linha)}</ul>

      {restantes.length > 0 && (
        <ModalDeConexoes
          rotuloDoBotao={t("verTodas", { n: mostradas.length })}
          titulo={t("todasAsConexoes")}
          textoFechar={t("fechar")}
          iconesDoResto={restantes.slice(0, 4).map((c) => (
            <span key={c.chave} className={c.visivel ? "" : "opacity-60"}>
              {c.icone}
            </span>
          ))}
        >
          {mostradas.map(linha)}
        </ModalDeConexoes>
      )}

      {temOculta && (
        <p className="text-xs text-texto-suave">{t("ajudaOculta")}</p>
      )}
    </div>
  );
}
