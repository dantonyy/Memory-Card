import { getTranslations } from "next-intl/server";
import { Aparencia } from "@/components/Aparencia";
import { EscolherBordaDoAvatar } from "@/components/EscolherBordaDoAvatar";
import { EscolherCapaDoPerfil } from "@/components/EscolherCapaDoPerfil";
import { FormularioPerfil } from "@/components/FormularioPerfil";
import { PrivacidadeDaConta } from "@/components/PrivacidadeDaConta";
import { TransicaoPagina } from "@/components/TransicaoPagina";

export default async function ConfiguracoesPage() {
  const t = await getTranslations("Configuracoes");

  return (
    <TransicaoPagina>
      <main className="mx-auto flex w-full max-w-md flex-col gap-8 p-6">
        <h1 className="font-display text-3xl font-bold">{t("titulo")}</h1>

        <section
          aria-labelledby="perfil-titulo"
          className="flex flex-col gap-4"
        >
          <h2 id="perfil-titulo" className="font-display text-xl font-semibold">
            {t("perfil")}
          </h2>
          <EscolherBordaDoAvatar />
          <EscolherCapaDoPerfil />
          <FormularioPerfil />
        </section>

        <PrivacidadeDaConta />

        <Aparencia />
      </main>
    </TransicaoPagina>
  );
}
