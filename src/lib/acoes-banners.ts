"use server";

import { revalidatePath } from "next/cache";
import {
  CODIGO_DO_BANNER,
  type DadosDoBanner,
  type ResultadoDoSalvar,
} from "./banners-admin";
import { ehAdmin } from "./admin";
import { prisma } from "./prisma";

const DATA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const CHAVE = /^[A-Za-z0-9_'-]{1,80}$/;

function lerData(texto: unknown): Date | null {
  if (typeof texto !== "string" || !DATA.test(texto)) return null;
  const data = new Date(`${texto}:00Z`);
  return Number.isNaN(data.getTime()) ? null : data;
}

// Toda Server Action pode ser chamada direto pelo navegador: cada uma confere o
// cargo e cada campo por conta própria.
export async function salvarBanner(
  dados: DadosDoBanner,
): Promise<ResultadoDoSalvar> {
  if (!(await ehAdmin())) return { ok: false, erro: "permissao" };

  const jogo = dados?.jogo;
  const tipo = dados?.tipo;
  if (jogo !== "GENSHIN" && jogo !== "HSR") return { ok: false, erro: "invalido" };
  if (tipo !== "personagem" && tipo !== "arma") return { ok: false, erro: "invalido" };
  if (typeof dados.destaque !== "string" || !CHAVE.test(dados.destaque)) {
    return { ok: false, erro: "invalido" };
  }
  if (
    !Array.isArray(dados.extras) ||
    dados.extras.length > 12 ||
    !dados.extras.every((e) => typeof e === "string" && CHAVE.test(e))
  ) {
    return { ok: false, erro: "invalido" };
  }
  const extras = [...new Set(dados.extras)].filter((e) => e !== dados.destaque);
  const inicio = lerData(dados.inicio);
  const fim = lerData(dados.fim);
  if (!inicio || !fim || fim <= inicio) return { ok: false, erro: "invalido" };
  const nome = typeof dados.nome === "string" ? dados.nome.trim().slice(0, 200) : "";
  const versao =
    typeof dados.versao === "string" ? dados.versao.trim().slice(0, 20) : "";

  // O destaque e os outros precisam existir no catálogo do jogo
  const chaves = [dados.destaque, ...extras];
  const itens = await prisma.gachaItem.findMany({
    where:
      jogo === "HSR"
        ? { game: jogo, itemId: { in: chaves } }
        : { game: jogo, nameKey: { in: chaves } },
    select: { itemId: true, nameKey: true, name: true, rarity: true, itemType: true },
  });
  const achados = new Map(
    itens.map((i) => [jogo === "HSR" ? i.itemId : i.nameKey, i] as const),
  );
  const principal = achados.get(dados.destaque);
  if (!principal || principal.rarity !== 5) return { ok: false, erro: "invalido" };
  if ((principal.itemType === "Character") !== (tipo === "personagem")) {
    return { ok: false, erro: "invalido" };
  }
  if (!extras.every((e) => achados.has(e))) return { ok: false, erro: "invalido" };

  const codigo = CODIGO_DO_BANNER[jogo][tipo];
  const publicar = dados.publicar === true;
  const campos = {
    bannerType: codigo,
    featuredItemId: dados.destaque,
    featuredFourIds: extras,
    name: nome || principal.name,
    version: versao,
    startsAt: inicio,
    endsAt: fim,
    // Daqui para a frente a sincronização automática não mexe mais neste banner
    manual: true,
    rascunho: !publicar,
  };

  if (dados.id !== undefined) {
    if (!Number.isInteger(dados.id)) return { ok: false, erro: "invalido" };
    const atual = await prisma.gachaBanner.findUnique({
      where: { id: dados.id },
      select: { game: true },
    });
    if (!atual || atual.game !== jogo) return { ok: false, erro: "invalido" };
    await prisma.gachaBanner.update({ where: { id: dados.id }, data: campos });
  } else {
    // No Genshin o id segue a mesma regra da sincronização, então ela reconhece este
    // banner quando ele aparecer na fonte e não cria um repetido
    const dia = inicio.toISOString().slice(0, 10).replace(/-/g, "");
    const bannerId =
      jogo === "GENSHIN"
        ? `${codigo}-${dia}-${dados.destaque}`
        : `manual-${codigo}-${dia}-${dados.destaque}`;
    const existe = await prisma.gachaBanner.findUnique({
      where: { game_bannerId: { game: jogo, bannerId } },
      select: { id: true },
    });
    if (existe) return { ok: false, erro: "existe" };
    await prisma.gachaBanner.create({ data: { game: jogo, bannerId, ...campos } });
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

// Publica (ou tira do ar) vários banners de uma vez
export async function publicarBanners(
  ids: number[],
  publicar: boolean,
): Promise<{ ok: boolean }> {
  if (!(await ehAdmin())) return { ok: false };
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.length > 200 ||
    !ids.every((id) => Number.isInteger(id))
  ) {
    return { ok: false };
  }
  await prisma.gachaBanner.updateMany({
    where: { id: { in: ids }, game: { in: ["GENSHIN", "HSR"] } },
    data: { rascunho: !publicar },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function apagarBanner(id: number): Promise<{ ok: boolean }> {
  if (!(await ehAdmin()) || !Number.isInteger(id)) return { ok: false };
  await prisma.gachaBanner.deleteMany({
    where: { id, game: { in: ["GENSHIN", "HSR"] } },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}
