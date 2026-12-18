import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { contarDenunciasPendentes } from "@/lib/acoes-moderacao";
import { ehAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { AtualizarCatalogo } from "./AtualizarCatalogo";
import { AtualizarJogos } from "./AtualizarJogos";

export async function PainelAdmin() {
  // Para quem não é admin, a página "não existe"
  if (!(await ehAdmin())) notFound();
  const t = await getTranslations("Admin");
  const novos = await prisma.feedback.count({ where: { status: "NEW" } });

  const denuncias = await contarDenunciasPendentes();

  return (
    <>
      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">{t("moderacao")}</h2>
          <p className="text-sm text-texto-suave">
            {t("moderacaoAjuda", { total: denuncias })}
          </p>
        </div>
        <Link
          href="/moderacao"
          className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
        >
          {t("verModeracao")}
        </Link>
      </section>

      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">{t("envios")}</h2>
          <p className="text-sm text-texto-suave">
            {t("enviosAjuda", { total: novos })}
          </p>
        </div>
        <Link
          href="/admin/envios"
          className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
        >
          {t("verEnvios")}
        </Link>
      </section>

      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">{t("novidades")}</h2>
          <p className="text-sm text-texto-suave">{t("novidadesAjuda")}</p>
        </div>
        <Link
          href="/admin/novidades"
          className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
        >
          {t("gerenciarNovidades")}
        </Link>
      </section>

      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">{t("banners")}</h2>
          <p className="text-sm text-texto-suave">{t("bannersAjuda")}</p>
        </div>
        <Link
          href="/admin/banners"
          className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
        >
          {t("gerenciarBanners")}
        </Link>
      </section>

      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">{t("numeros")}</h2>
          <p className="text-sm text-texto-suave">{t("numerosAjuda")}</p>
        </div>
        <Link
          href="/admin/numeros"
          className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
        >
          {t("verNumeros")}
        </Link>
      </section>

      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">{t("usuarios")}</h2>
          <p className="text-sm text-texto-suave">{t("usuariosAjuda")}</p>
        </div>
        <Link
          href="/admin/usuarios"
          className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
        >
          {t("gerenciarUsuarios")}
        </Link>
      </section>

      <section className="flex flex-col gap-3 rounded-cartao bg-cartao p-4 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">{t("cargos")}</h2>
          <p className="text-sm text-texto-suave">{t("cargosAjuda")}</p>
        </div>
        <Link
          href="/admin/cargos"
          className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-primaria px-5 text-sm font-bold text-sobre-primaria"
        >
          {t("gerenciar")}
        </Link>
      </section>

      <section className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">{t("catalogo")}</h2>
          <p className="text-sm text-texto-suave">{t("catalogoAjuda")}</p>
        </div>
        <AtualizarCatalogo />
      </section>

      <section className="flex flex-col gap-4 rounded-cartao bg-cartao p-4 md:p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">{t("jogos")}</h2>
          <p className="text-sm text-texto-suave">{t("jogosAjuda")}</p>
        </div>
        <AtualizarJogos />
      </section>
    </>
  );
}
