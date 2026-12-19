import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { contarDenunciasPendentes } from "@/lib/acoes-moderacao";
import { ehAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { classesDoBotao } from "./ui/Botao";
import { AtualizarCatalogo } from "./AtualizarCatalogo";
import { AtualizarJogos } from "./AtualizarJogos";

export async function PainelAdmin() {
  // Para quem não é admin, a página "não existe"
  if (!(await ehAdmin())) notFound();
  const t = await getTranslations("Admin");
  const novos = await prisma.feedback.count({ where: { status: "NEW" } });

  const denuncias = await contarDenunciasPendentes();

  const itens = [
    { chave: "moderacao", ajuda: t("moderacaoAjuda", { total: denuncias }), href: "/moderacao", rotulo: t("verModeracao") },
    { chave: "envios", ajuda: t("enviosAjuda", { total: novos }), href: "/admin/envios", rotulo: t("verEnvios") },
    { chave: "novidades", ajuda: t("novidadesAjuda"), href: "/admin/novidades", rotulo: t("gerenciarNovidades") },
    { chave: "banners", ajuda: t("bannersAjuda"), href: "/admin/banners", rotulo: t("gerenciarBanners") },
    { chave: "numeros", ajuda: t("numerosAjuda"), href: "/admin/numeros", rotulo: t("verNumeros") },
    { chave: "usuarios", ajuda: t("usuariosAjuda"), href: "/admin/usuarios", rotulo: t("gerenciarUsuarios") },
    { chave: "cargos", ajuda: t("cargosAjuda"), href: "/admin/cargos", rotulo: t("gerenciar") },
  ] as const;

  return (
    <>
      <div className="grid gap-[18px] md:grid-cols-2">
        {itens.map((item) => (
          <section
            key={item.chave}
            className="vidro flex flex-col gap-3 rounded-[20px] border border-luz p-4 md:p-5"
          >
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-xl">{t(item.chave)}</h2>
              <p className="text-sm text-texto-suave">{item.ajuda}</p>
            </div>
            <Link
              href={item.href}
              className={classesDoBotao({ className: "mt-auto self-start" })}
            >
              {item.rotulo}
            </Link>
          </section>
        ))}
      </div>

      <section className="vidro flex flex-col gap-4 rounded-[20px] border border-luz p-4 md:p-5">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl">{t("catalogo")}</h2>
          <p className="text-sm text-texto-suave">{t("catalogoAjuda")}</p>
        </div>
        <AtualizarCatalogo />
      </section>

      <section className="vidro flex flex-col gap-4 rounded-[20px] border border-luz p-4 md:p-5">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl">{t("jogos")}</h2>
          <p className="text-sm text-texto-suave">{t("jogosAjuda")}</p>
        </div>
        <AtualizarJogos />
      </section>
    </>
  );
}
