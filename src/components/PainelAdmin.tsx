import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ehAdmin } from "@/lib/admin";
import { AtualizarCatalogo } from "./AtualizarCatalogo";

export async function PainelAdmin() {
  // Para quem não é admin, a página "não existe"
  if (!(await ehAdmin())) notFound();
  const t = await getTranslations("Admin");

  return (
    <section className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">{t("catalogo")}</h2>
        <p className="text-sm text-texto-suave">{t("catalogoAjuda")}</p>
      </div>
      <AtualizarCatalogo />
    </section>
  );
}
