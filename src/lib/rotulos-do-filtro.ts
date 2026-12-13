import { getTranslations } from "next-intl/server";
import { TAGS_DE_POSTAGEM } from "./postagens";

export async function rotulosDoFiltro(): Promise<Record<string, string>> {
  const t = await getTranslations("Comunidade");
  return Object.fromEntries([
    ["TUDO", t("tudo")],
    ["RECENTES", t("recentes")],
    ["POPULARES", t("populares")],
    ...TAGS_DE_POSTAGEM.map((tag) => [tag, t(`tag.${tag}`)]),
  ]);
}
