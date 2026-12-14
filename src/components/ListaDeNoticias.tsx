import { getLocale, getTranslations } from "next-intl/server";
import { buscarNoticias, FONTES } from "@/lib/noticias";
import { cartoesDeNoticias } from "./cartoesDeNoticias";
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
        linkDaFonte: true,
      })}
      fontes={FONTES.map(({ id, nome }) => ({ id, nome }))}
      rotuloTodas={t("todas")}
      vazio={t("vazio")}
      rotuloVerMais={t("verMais")}
    />
  );
}
