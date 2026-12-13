import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { limparDadosDaSteam } from "@/lib/dados-da-steam";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import { buscarPerfilSteam, urlBase, validarRetorno } from "@/lib/steam";

export async function GET(request: Request) {
  const base = urlBase();

  function terminar(resultado: "ok" | "erro" | "em-uso") {
    const resposta = NextResponse.redirect(
      new URL(`/configuracoes?secao=conexoes&steam=${resultado}`, base),
    );
    // O código vale uma vez só
    resposta.cookies.delete({ name: "steam_estado", path: "/api/steam" });
    return resposta;
  }

  const sessao = await obterSessao();
  if (!sessao) {
    return NextResponse.redirect(new URL("/entrar", base));
  }

  const url = new URL(request.url);
  const estado = url.searchParams.get("estado");
  const guardado = (await cookies()).get("steam_estado")?.value;
  if (!estado || !guardado || estado !== guardado) {
    return terminar("erro");
  }

  const steamId = await validarRetorno(
    url.searchParams,
    `${base}/api/steam/retorno?estado=${estado}`,
  );
  if (!steamId) return terminar("erro");

  const userId = sessao.user.id;

  // Esta conta Steam já é de outra pessoa?
  const dona = await prisma.externalAccount.findUnique({
    where: { provider_externalId: { provider: "STEAM", externalId: steamId } },
    select: { userId: true },
  });
  if (dona && dona.userId !== userId) return terminar("em-uso");

  // O perfil é só um enfeite: se falhar, vincula mesmo assim
  const perfil = await buscarPerfilSteam(steamId).catch(() => null);

  // Trocou de conta Steam: o que era da conta anterior deixa de valer
  const anterior = await prisma.externalAccount.findUnique({
    where: { userId_provider: { userId, provider: "STEAM" } },
    select: { externalId: true },
  });
  if (anterior && anterior.externalId !== steamId) {
    await limparDadosDaSteam(userId);
  }

  await prisma.externalAccount.upsert({
    where: { userId_provider: { userId, provider: "STEAM" } },
    create: {
      userId,
      provider: "STEAM",
      externalId: steamId,
      displayName: perfil?.nome ?? null,
      avatarUrl: perfil?.avatar ?? null,
    },
    update: {
      externalId: steamId,
      displayName: perfil?.nome ?? null,
      avatarUrl: perfil?.avatar ?? null,
      lastSyncedAt: null,
    },
  });

  return terminar("ok");
}
