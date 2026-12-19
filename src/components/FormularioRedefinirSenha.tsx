"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Link, useRouter } from "@/i18n/navigation";

import { Botao } from "./ui/Botao";
import { classeCampo as campoBase } from "./ui/estilos";

const classeCampo = `${campoBase} w-full`;

const MINIMO = 8;

export function FormularioRedefinirSenha() {
  const t = useTranslations("RedefinirSenha");
  const router = useRouter();
  const parametros = useSearchParams();
  // O Better Auth manda a pessoa para cá com ?token=... (ou ?error=INVALID_TOKEN)
  const token = parametros.get("token");
  const linkRuim = !token || parametros.get("error") !== null;

  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!token) return;
    setErro(null);

    const dados = new FormData(evento.currentTarget);
    const nova = String(dados.get("nova"));
    const confirmar = String(dados.get("confirmar"));

    if (nova.length < MINIMO) {
      setErro(t("dica"));
      return;
    }
    if (nova !== confirmar) {
      setErro(t("senhasDiferentes"));
      return;
    }

    setSalvando(true);
    const idToast = toast.loading(t("salvando"));

    const { error } = await authClient.resetPassword({
      newPassword: nova,
      token,
    });

    setSalvando(false);

    if (error) {
      const invalido = error.code === "INVALID_TOKEN";
      toast.error(invalido ? t("linkInvalido") : t("erroGeral"), {
        id: idToast,
      });
      setErro(invalido ? t("linkInvalido") : t("erroGeral"));
      return;
    }

    toast.success(t("sucesso"), { id: idToast });
    router.push("/entrar");
  }

  if (linkRuim) {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="rounded-2xl border border-perigo/40 bg-white/[.04] p-4 text-sm text-perigo">
          {t("linkInvalido")}
        </p>
        <Link
          href="/esqueci-senha"
          className="text-center text-[13px] font-semibold text-primaria-clara hover:underline"
        >
          {t("pedirNovo")}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
        {t("novaSenha")}
        <input
          name="nova"
          type="password"
          required
          minLength={MINIMO}
          autoComplete="new-password"
          className={classeCampo}
        />
        <span className="text-xs font-normal text-texto-suave">
          {t("dica")}
        </span>
      </label>

      <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
        {t("confirmarSenha")}
        <input
          name="confirmar"
          type="password"
          required
          minLength={MINIMO}
          autoComplete="new-password"
          className={classeCampo}
        />
      </label>

      {erro && (
        <p role="alert" className="text-sm text-perigo">
          {erro}
        </p>
      )}

      <Botao type="submit" variante="primario" disabled={salvando} className="w-full">
        {salvando ? t("salvando") : t("botao")}
      </Botao>
    </form>
  );
}
