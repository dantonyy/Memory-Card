"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Link } from "@/i18n/navigation";

const classeCampo =
  "h-12 w-full rounded-xl border border-borda bg-cartao px-4 text-texto placeholder:text-texto-suave focus:border-primaria focus:outline-none";

export function FormularioEsqueciSenha() {
  const t = useTranslations("EsqueciSenha");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);
    const idToast = toast.loading(t("enviando"));

    const dados = new FormData(evento.currentTarget);
    const email = String(dados.get("email")).trim();

    // Sempre a mesma resposta, exista a conta ou não (não revela quem tem cadastro)
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/redefinir-senha",
    });

    setEnviando(false);

    if (error) {
      toast.error(t("erroGeral"), { id: idToast });
      return;
    }

    toast.success(t("enviado"), { id: idToast });
    setEnviado(true);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-texto-suave">{t("explicacao")}</p>

      {enviado ? (
        <p role="status" className="rounded-xl bg-cartao p-4 text-sm">
          {t("enviado")}
        </p>
      ) : (
        <form onSubmit={aoEnviar} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t("email")}
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className={classeCampo}
            />
          </label>

          <button
            type="submit"
            disabled={enviando}
            className="h-12 rounded-full bg-primaria font-semibold text-white shadow-[0_0_16px_rgba(139,92,246,0.5)] disabled:opacity-60"
          >
            {enviando ? t("enviando") : t("botao")}
          </button>
        </form>
      )}

      <Link
        href="/entrar"
        className="text-center text-sm font-semibold text-primaria-clara"
      >
        {t("voltar")}
      </Link>
    </div>
  );
}
