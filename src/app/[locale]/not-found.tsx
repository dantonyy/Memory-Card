import { getTranslations } from "next-intl/server";
import { classesDoBotao } from "@/components/ui/Botao";
import { Link } from "@/i18n/navigation";

// Página não encontrada (também aparece quando o código chama notFound())
export default async function NaoEncontrada() {
  const t = await getTranslations("NaoEncontrada");

  return (
    <main className="pagina mx-auto w-full max-w-[440px] md:mt-8">
      <div className="vidro flex flex-col items-center gap-3 rounded-[20px] border border-luz p-6 text-center md:p-8">
        <p className="font-display text-[54px] leading-none">404</p>
        <h1 className="text-sm text-texto-suave">{t("texto")}</h1>
        <Link href="/" className={classesDoBotao({ className: "mt-2" })}>
          {t("voltar")}
        </Link>
      </div>
    </main>
  );
}
