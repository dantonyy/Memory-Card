import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Carregando } from "@/components/Carregando";
import { ListaDeUsuarios } from "@/components/ListaDeUsuarios";
import { TransicaoPagina } from "@/components/TransicaoPagina";
import { Link } from "@/i18n/navigation";

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string | string[] }>;
}) {
  const t = await getTranslations("Admin");

  return (
    <TransicaoPagina>
      <main className="pagina flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <Link
            href="/admin"
            className="flex min-h-11 items-center text-sm font-semibold text-primaria-clara hover:underline"
          >
            {t("voltar")}
          </Link>
          <h1 className="font-display text-2xl font-bold">{t("usuarios")}</h1>
        </div>
        <Suspense fallback={<Carregando />}>
          <ListaDeUsuarios searchParams={searchParams} />
        </Suspense>
      </main>
    </TransicaoPagina>
  );
}
