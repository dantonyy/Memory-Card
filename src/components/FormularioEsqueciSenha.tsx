"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Link } from "@/i18n/navigation";

import { Botao } from "./ui/Botao";
import { classeCampo as campoBase } from "./ui/estilos";

const classeCampo = `${campoBase} w-full`;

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
        <p role="status" className="rounded-2xl border border-white/[.07] bg-white/[.04] p-4 text-sm">
          {t("enviado")}
        </p>
      ) : (
        <form onSubmit={aoEnviar} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
            {t("email")}
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className={classeCampo}
            />
          </label>

          <Botao type="submit" variante="primario" disabled={enviando} className="w-full">
            {enviando ? t("enviando") : t("botao")}
          </Botao>
        </form>
      )}

      <Link
        href="/entrar"
        className="text-center text-[13px] font-semibold text-primaria-clara hover:underline"
      >
        {t("voltar")}
      </Link>
    </div>
  );
}
