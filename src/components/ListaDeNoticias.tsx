import { getLocale, getTranslations } from "next-intl/server";
import { buscarNoticias, FONTES } from "@/lib/noticias";
import {
  cartoesDeNoticias,
  CLASSE_DO_CARTAO_DE_NOTICIA,
} from "./cartoesDeNoticias";
import { FiltroDeNoticias } from "./FiltroDeNoticias";

export async function ListaDeNoticias() {
  const [t, locale, noticias] = await Promise.all([
    getTranslations("Noticias"),
    getLocale(),
    buscarNoticias(),
  ]);

  return (
    <FiltroDeNoticias
      itens={cartoesDeNoticias(noticias, {
        locale,
        rotuloNovaAba: t("abreEmNovaAba"),
        rotuloLer: t("lerNoPortal"),
      })}
      fontes={FONTES.map(({ id, nome, icone }) => ({ id, nome, icone }))}
      rotuloTodas={t("todas")}
      vazio={t("vazio")}
      rotuloVerMais={t("verMais")}
      classeDoItem={CLASSE_DO_CARTAO_DE_NOTICIA}
    />
  );
}
