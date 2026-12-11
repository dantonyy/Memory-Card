"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";

const classeCampo =
  "h-12 w-full rounded-xl border border-borda bg-cartao-2 px-4 text-texto placeholder:text-texto-suave focus:border-primaria focus:outline-none disabled:opacity-60";

// Quem entra pelo Discord chega sem @usuario. Enquanto não escolher um,
// este aviso fica na frente de tudo e o site não pode ser usado.
export function ExigirNomeDeUsuario() {
  const t = useTranslations("NomeDeUsuarioObrigatorio");
  const router = useRouter();
  const { data: sessao } = authClient.useSession();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const precisa = Boolean(sessao) && !sessao?.user.username;

  // <dialog> aberto com showModal() bloqueia o resto da página (nada atrás recebe clique ou foco)
  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    if (precisa && !el.open) el.showModal();
    if (!precisa && el.open) el.close();
  }, [precisa]);

  if (!precisa || !sessao) return null;

  async function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);

    const dados = new FormData(evento.currentTarget);
    const nome = String(dados.get("nome")).trim();
    const usuario = String(dados.get("usuario")).trim();

    if (!/^[A-Za-z0-9_.]{3,20}$/.test(usuario)) {
      setErro(t("usuarioInvalido"));
      return;
    }

    setSalvando(true);

    // 1) O nome já está em uso? (checa antes para dar uma mensagem clara)
    const checagem = await authClient.isUsernameAvailable({ username: usuario });
    if (checagem.data && checagem.data.available === false) {
      setSalvando(false);
      setErro(t("usuarioEmUso"));
      return;
    }

    // 2) Salva usuário e nome de exibição
    const { error } = await authClient.updateUser({
      name: nome || sessao!.user.name,
      username: usuario,
      displayUsername: usuario,
    });

    if (error) {
      setSalvando(false);
      setErro(
        error.code === "USERNAME_IS_ALREADY_TAKEN"
          ? t("usuarioEmUso")
          : t("erroGenerico"),
      );
      return;
    }

    // Atualiza a sessão no navegador e as telas montadas no servidor
    authClient.$store.notify("$sessionSignal");
    router.refresh();
    setSalvando(false);
  }

  return (
    <dialog
      ref={dialogo}
      // Esc (cancel) não fecha: a pessoa precisa preencher
      onCancel={(evento) => evento.preventDefault()}
      aria-labelledby="titulo-nome-de-usuario"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-cartao border border-borda bg-cartao p-6 text-texto shadow-suave backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={aoEnviar} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="titulo-nome-de-usuario"
            className="font-display text-xl font-bold"
          >
            {t("titulo")}
          </h2>
          <p className="text-sm text-texto-suave">{t("descricao")}</p>
        </div>

        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          {t("usuario")}
          <input
            name="usuario"
            type="text"
            required
            minLength={3}
            maxLength={20}
            pattern="[A-Za-z0-9_.]+"
            autoComplete="username"
            autoCapitalize="none"
            disabled={salvando}
            placeholder={t("placeholderUsuario")}
            className={classeCampo}
          />
          <span className="text-xs font-normal text-texto-suave">
            {t("dicaUsuario")}
          </span>
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          {t("nome")}
          <input
            name="nome"
            type="text"
            required
            defaultValue={sessao.user.name}
            autoComplete="name"
            disabled={salvando}
            className={classeCampo}
          />
          <span className="text-xs font-normal text-texto-suave">
            {t("dicaNome")}
          </span>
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
          {salvando ? t("salvando") : t("continuar")}
        </button>
      </form>
    </dialog>
  );
}
