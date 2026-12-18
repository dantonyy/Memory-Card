import { classeCartao } from "./ui/estilos";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ehModerador } from "@/lib/admin";
import { buscarPostagens } from "@/lib/buscar-postagens";
import { obterSessao } from "@/lib/sessao";
import { itensDasPostagens } from "./itensDasPostagens";
import { ListaComVerMais } from "./ListaComVerMais";

// As últimas conversas, na página inicial
export async function ComunidadeNoInicio() {
  const [t, sessao] = await Promise.all([
    getTranslations("Comunidade"),
    obterSessao(),
  ]);
  const meuId = sessao?.user.id ?? null;
  const [postagens, moderador] = await Promise.all([
    buscarPostagens(meuId, {}, 5),
    ehModerador(),
  ]);
  const itens = await itensDasPostagens(postagens, { meuId, moderador });

  return (
    <section aria-labelledby="comunidade-titulo" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2
          id="comunidade-titulo"
          className="mr-auto font-display text-xl font-bold"
        >
          {t("noInicio")}
        </h2>
        <Link
          href="/comunidade"
          className="flex min-h-11 items-center text-sm font-semibold text-primaria-clara underline"
        >
          {t("verTudo")}
        </Link>
      </div>
      {itens.length > 0 ? (
        <ListaComVerMais itens={itens} rotuloVerMais={t("verMais")} />
      ) : (
        <p className={`text-sm text-texto-suave ${classeCartao}`}>
          {t("vazio")}
        </p>
      )}
    </section>
  );
}
