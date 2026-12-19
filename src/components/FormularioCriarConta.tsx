"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import { Link, useRouter } from "@/i18n/navigation";

import { Botao } from "./ui/Botao";
import { classeCampo as campoBase } from "./ui/estilos";

const classeCampo = `${campoBase} w-full`;

export function FormularioCriarConta() {
  const t = useTranslations("CriarConta");
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);

    const dados = new FormData(evento.currentTarget);
    const { error } = await authClient.signUp.email({
      name: String(dados.get("nome")),
      username: String(dados.get("usuario")),
      email: String(dados.get("email")),
      password: String(dados.get("senha")),
    });

    setEnviando(false);

    if (error) {
      setErro(error.message ?? t("erroGenerico"));
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
        {t("nome")}
        <input
          name="nome"
          type="text"
          required
          autoComplete="name"
          className={classeCampo}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
        {t("usuario")}
        <input
          name="usuario"
          type="text"
          required
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_.]+"
          autoComplete="username"
          className={classeCampo}
        />
        <span className="text-xs font-normal text-texto-suave">
          {t("dicaUsuario")}
        </span>
      </label>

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

      <label className="flex flex-col gap-1.5 text-xs font-semibold text-texto-suave">
        {t("senha")}
        <input
          name="senha"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={classeCampo}
        />
        <span className="text-xs font-normal text-texto-suave">
          {t("dicaSenha")}
        </span>
      </label>

      {erro && (
        <p role="alert" className="text-sm text-perigo">
          {erro}
        </p>
      )}

      <Botao type="submit" variante="primario" disabled={enviando} className="w-full">
        {enviando ? t("enviando") : t("botao")}
      </Botao>

      <Link
        href="/entrar"
        className="text-center text-[13px] font-semibold text-primaria-clara hover:underline"
      >
        {t("jaTenhoConta")}
      </Link>
    </form>
  );
}
