import { getTranslations } from "next-intl/server";
import { urlDaImagemIgdb } from "@/lib/capa-do-perfil";
import { buscarCapturasDoJogo } from "@/lib/jogos";
import { GaleriaDeCapturas } from "./GaleriaDeCapturas";

// Faixa de capturas de tela; clicar abre o visualizador na própria página.
export async function CapturasDoJogo({ igdbId }: { igdbId: number }) {
  const t = await getTranslations("Jogo");
  const ids = await buscarCapturasDoJogo(igdbId);
  if (ids.length === 0) return null;

  return (
    <section aria-labelledby="capturas-titulo" className="flex min-w-0 flex-col gap-3.5">
      <h2 id="capturas-titulo" className="font-display text-[22px]">
        {t("capturas")}
      </h2>
      <GaleriaDeCapturas
        capturas={ids.map((id) => ({
          miniatura: urlDaImagemIgdb(id, "t_screenshot_med"),
          grande: urlDaImagemIgdb(id, "t_1080p"),
        }))}
        textos={{
          titulo: t("capturas"),
          abrir: t.raw("abrirCaptura") as string,
          fechar: t("fecharCaptura"),
          anterior: t("capturaAnterior"),
          proxima: t("capturaProxima"),
          contagem: t.raw("capturaDe") as string,
        }}
      />
    </section>
  );
}
