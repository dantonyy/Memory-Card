"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";

// Busca o nome de usuário do Discord de quem está logado e guarda no perfil.
// O token do Discord só existe na memória do servidor durante esta chamada.
// Os console.error abaixo são diagnóstico temporário: nunca imprimem o token.
export async function atualizarNomeDoDiscord(): Promise<{
  ok: boolean;
  nome?: string;
}> {
  const sessao = await obterSessao();
  if (!sessao) {
    console.error("[discord] sem sessão");
    return { ok: false };
  }

  // Só o id da conta é lido do banco (nunca o token)
  const conta = await prisma.account.findFirst({
    where: { userId: sessao.user.id, providerId: "discord" },
    select: { id: true },
  });
  if (!conta) {
    console.error("[discord] conta do Discord não encontrada");
    return { ok: false };
  }

  let accessToken: string | undefined;
  try {
    const resultado = await auth.api.getAccessToken({
      body: { accountId: conta.id },
      headers: await headers(),
    });
    accessToken = resultado.accessToken;
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : String(erro);
    console.error("[discord] getAccessToken falhou:", mensagem);
    return { ok: false };
  }

  if (!accessToken) {
    console.error("[discord] getAccessToken não devolveu token");
    return { ok: false };
  }

  try {
    const resposta = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!resposta.ok) {
      console.error(
        "[discord] API do Discord respondeu status",
        resposta.status,
      );
      return { ok: false };
    }

    const perfil = (await resposta.json()) as { username?: unknown };
    const nome =
      typeof perfil.username === "string" ? perfil.username.trim() : "";
    if (nome === "") {
      console.error("[discord] resposta sem username");
      return { ok: false };
    }

    // userId vem sempre da sessão, nunca do cliente
    await prisma.user.update({
      where: { id: sessao.user.id },
      data: { discordUsername: nome.slice(0, 64) },
    });

    return { ok: true, nome };
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : String(erro);
    console.error("[discord] falha ao consultar ou gravar:", mensagem);
    return { ok: false };
  }
}
