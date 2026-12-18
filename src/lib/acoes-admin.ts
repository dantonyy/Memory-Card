"use server";

import { revalidatePath } from "next/cache";
import type { Papel } from "@/components/SeloDeCargo";
import { buscarMeuPapel, ehAdmin } from "@/lib/admin";
import { gravarNumerosNaInicial } from "@/lib/configuracoes-do-site";
import { prisma } from "@/lib/prisma";
import { obterSessao } from "@/lib/sessao";
import {
  atualizarLoteDeJogos,
  type ProgressoDaAtualizacao,
} from "@/lib/sincronizar-igdb";
import {
  sincronizarCatalogoGenshin,
  sincronizarCatalogoHsr,
  sincronizarCatalogoWuwa,
  sincronizarCatalogoZzz,
  type ResultadoDaSincronia,
} from "@/lib/sincronizar-catalogo-gacha";
import { sincronizarBannersGenshin } from "@/lib/sincronizar-banners-genshin";
import { sincronizarBannersHsr } from "@/lib/sincronizar-banners-hsr";

// Toda Server Action pode ser chamada direto pelo navegador, então cada uma
// confere a permissão por conta própria, mesmo que o botão só apareça na /admin.
export async function atualizarCatalogoGacha(
  jogo: "GENSHIN" | "HSR" | "ZZZ" | "WUWA",
): Promise<{ ok: true; resultado: ResultadoDaSincronia } | { ok: false }> {
  if (!(await ehAdmin())) return { ok: false };
  if (
    jogo !== "GENSHIN" &&
    jogo !== "HSR" &&
    jogo !== "ZZZ" &&
    jogo !== "WUWA"
  ) {
    return { ok: false };
  }

  try {
    // O mesmo botão traz os banners, antes do catálogo que os usa
    if (jogo === "HSR") await sincronizarBannersHsr();
    if (jogo === "GENSHIN") await sincronizarBannersGenshin();
    // O ZZZ ainda não tem banners: só o catálogo (agentes, W-Engines e ícones)
    const resultado =
      jogo === "GENSHIN"
        ? await sincronizarCatalogoGenshin()
        : jogo === "ZZZ"
          ? await sincronizarCatalogoZzz()
          : jogo === "WUWA"
            ? await sincronizarCatalogoWuwa()
            : await sincronizarCatalogoHsr();
    return { ok: true, resultado };
  } catch (erro) {
    console.error("Falha ao atualizar o catálogo", jogo, erro);
    return { ok: false };
  }
}

// Só para o menu mostrar o selo e o link (a /admin confere a permissão de novo)
export async function meuPapel(): Promise<Papel> {
  return buscarMeuPapel();
}

const PAPEIS: Papel[] = ["USUARIO", "MODERADOR", "ADMIN"];

// Muda o papel de outra pessoa. Só admin, e nunca o próprio papel: assim o site
// não fica sem nenhum administrador por um clique errado.
export async function definirPapel(
  pessoaId: string,
  papel: Papel,
): Promise<{ ok: boolean }> {
  // Os argumentos vêm do navegador, então tudo é conferido aqui
  if (!(await ehAdmin())) return { ok: false };
  if (typeof pessoaId !== "string" || !PAPEIS.includes(papel)) {
    return { ok: false };
  }
  const sessao = await obterSessao();
  if (!sessao || sessao.user.id === pessoaId) return { ok: false };

  const resultado = await prisma.user.updateMany({
    where: { id: pessoaId },
    data: { papel },
  });
  if (resultado.count !== 1) return { ok: false };

  console.log(`Papel alterado: ${sessao.user.id} definiu ${pessoaId} como ${papel}`);
  // O selo aparece em várias páginas
  revalidatePath("/", "layout");
  return { ok: true };
}

// Atualiza um lote de jogos com o que mudou no IGDB
export async function atualizarJogosDoIgdb(): Promise<
  { ok: true; progresso: ProgressoDaAtualizacao } | { ok: false }
> {
  if (!(await ehAdmin())) return { ok: false };
  try {
    const progresso = await atualizarLoteDeJogos();
    if (progresso.terminou) revalidatePath("/", "layout");
    return { ok: true, progresso };
  } catch (erro) {
    console.error("Falha ao atualizar os jogos", erro);
    return { ok: false };
  }
}

// Mostra ou esconde o bloco "em números" da página inicial
export async function definirNumerosNaInicial(
  visivel: boolean,
): Promise<{ ok: boolean }> {
  if (!(await ehAdmin()) || typeof visivel !== "boolean") return { ok: false };
  await gravarNumerosNaInicial(visivel);
  revalidatePath("/", "layout");
  return { ok: true };
}
