"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Link, useRouter } from "@/i18n/navigation";

const classeCampo =
  "h-12 w-full rounded-xl border border-borda bg-cartao px-4 text-texto placeholder:text-texto-suave focus:border-primaria focus:outline-none";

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
        <p role="alert" className="rounded-xl bg-cartao p-4 text-sm text-rose-300">
          {t("linkInvalido")}
        </p>
        <Link
          href="/esqueci-senha"
          className="text-center text-sm font-semibold text-primaria-clara"
        >
          {t("pedirNovo")}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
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

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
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
        <p role="alert" className="text-sm text-rose-300">
          {erro}
        </p>
      )}

      <button
        type="submit"
        disabled={salvando}
        className="h-12 rounded-full bg-primaria font-semibold text-white shadow-[0_0_16px_rgba(139,92,246,0.5)] disabled:opacity-60"
      >
        {salvando ? t("salvando") : t("botao")}
      </button>
    </form>
  );
}
