"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import { Link, useRouter } from "@/i18n/navigation";

const classeCampo =
  "h-12 w-full rounded-xl border border-borda bg-fundo px-4 text-texto placeholder:text-texto-suave focus:border-primaria focus:outline-none";

export function FormularioEntrar() {
  const t = useTranslations("Entrar");
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);

    const dados = new FormData(evento.currentTarget);
    const identificador = String(dados.get("identificador")).trim();
    const senha = String(dados.get("senha"));

    const { error } = identificador.includes("@")
      ? await authClient.signIn.email({ email: identificador, password: senha })
      : await authClient.signIn.username({
          username: identificador,
          password: senha,
        });

    setEnviando(false);

    if (error) {
      setErro(
        t(error.code === "CONTA_BLOQUEADA" ? "bloqueada" : "erroCredenciais"),
      );
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {t("identificador")}
        <input
          name="identificador"
          type="text"
          required
          autoComplete="username"
          className={classeCampo}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {t("senha")}
        <input
          name="senha"
          type="password"
          required
          autoComplete="current-password"
          className={classeCampo}
        />
      </label>

      <Link
        href="/esqueci-senha"
        className="-mt-2 self-end text-sm font-semibold text-primaria-clara"
      >
        {t("esqueciSenha")}
      </Link>

      {erro && (
        <p role="alert" className="text-sm text-destaque">
          {erro}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="h-12 rounded-full bg-primaria font-semibold text-sobre-primaria shadow-suave disabled:opacity-60"
      >
        {enviando ? t("enviando") : t("botao")}
      </button>

      <Link
        href="/criar-conta"
        className="text-center text-sm font-semibold text-primaria-clara"
      >
        {t("criarConta")}
      </Link>
    </form>
  );
}
