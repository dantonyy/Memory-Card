"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import { Link } from "@/i18n/navigation";
import { buscarMinhaBio, salvarMinhaBio } from "@/lib/acoes-perfil";
import { Botao, classesDoBotao } from "./ui/Botao";
import { classeCampo as campoBase } from "./ui/estilos";

const LIMITE_BIO = 160;

const classeCampo = `${campoBase} w-full`;

const classeTextarea =
  "w-full resize-none rounded-controle border border-luz bg-vidro px-3 py-3 backdrop-blur-md text-sm text-texto outline-none placeholder:text-texto-suave focus-visible:border-primaria focus-visible:ring-2 focus-visible:ring-primaria/30 disabled:opacity-60";

const classeRotulo = "flex flex-col gap-1.5 text-xs font-semibold text-texto-suave";

export function FormularioPerfil() {
  const t = useTranslations("Configuracoes");
  const { data: sessao, isPending } = authClient.useSession();
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [bio, setBio] = useState("");
  const [bioCarregada, setBioCarregada] = useState(false);

  const logado = Boolean(sessao);

  // Busca a bio atual quando já sabemos que há alguém logado
  useEffect(() => {
    if (!logado) return;
    let ativo = true;
    buscarMinhaBio()
      .then((texto) => {
        if (!ativo) return;
        setBio(texto);
        setBioCarregada(true);
      })
      .catch(() => {
        if (ativo) setBioCarregada(true);
      });
    return () => {
      ativo = false;
    };
  }, [logado]);

  // Só mostra o esqueleto na 1ª carga: se a sessão for revalidada em segundo plano
  // (ex.: ao voltar para a aba), o formulário não pode sumir e remontar piscando
  if (isPending && !sessao) {
    return (
      <div
        aria-hidden="true"
        className="h-48 animate-pulse rounded-controle bg-white/5"
      />
    );
  }

  if (!sessao) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-texto-suave">{t("precisaEntrar")}</p>
        <Link
          href="/entrar"
          className={classesDoBotao({ variante: "primario" })}
        >
          {t("entrar")}
        </Link>
      </div>
    );
  }

  const usuarioAtual =
    sessao.user.displayUsername ?? sessao.user.username ?? "";

  async function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setSalvo(false);
    setSalvando(true);

    const dados = new FormData(evento.currentTarget);
    const nome = String(dados.get("nome")).trim();
    const usuario = String(dados.get("usuario")).trim();
    const mudouUsuario = usuario !== "" && usuario !== usuarioAtual;

    const { error } = await authClient.updateUser({
      name: nome,
      ...(mudouUsuario ? { username: usuario, displayUsername: usuario } : {}),
    });

    if (error) {
      setSalvando(false);
      setErro(error.message ?? t("erroGenerico"));
      return;
    }

    // Só mexe na bio depois de ela ter sido carregada,
    // para nunca apagar o texto por engano
    if (bioCarregada) {
      const resultado = await salvarMinhaBio(bio);
      if (!resultado.ok) {
        setSalvando(false);
        setErro(t("erroSobreMim"));
        return;
      }
    }

    setSalvando(false);
    setSalvo(true);
  }

  return (
    <form onSubmit={aoEnviar} className="flex flex-col gap-4">
      <label className={classeRotulo}>
        {t("nome")}
        <input
          name="nome"
          type="text"
          required
          defaultValue={sessao.user.name}
          autoComplete="off"
          className={classeCampo}
        />
      </label>

      <label className={classeRotulo}>
        {t("usuario")}
        <input
          name="usuario"
          type="text"
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_.]+"
          defaultValue={usuarioAtual}
          autoComplete="off"
          className={classeCampo}
        />
        <span className="text-xs font-normal text-texto-suave">
          {t("dicaUsuario")}
        </span>
      </label>

      <label className={classeRotulo}>
        {t("sobreMim")}
        <textarea
          name="sobreMim"
          rows={3}
          maxLength={LIMITE_BIO}
          value={bio}
          disabled={!bioCarregada}
          onChange={(evento) => setBio(evento.target.value)}
          placeholder={t("placeholderSobreMim")}
          className={classeTextarea}
        />
        <span className="flex items-start justify-between gap-3 text-xs font-normal text-texto-suave">
          <span>{t("dicaSobreMim")}</span>
          <span aria-hidden="true" className="shrink-0 tabular-nums">
            {[...bio].length}/{LIMITE_BIO}
          </span>
        </span>
      </label>

      {erro && (
        <p role="alert" className="text-sm text-perigo">
          {erro}
        </p>
      )}
      {salvo && (
        <p role="status" className="text-sm text-nota">
          {t("salvo")}
        </p>
      )}

      <div>
        <Botao type="submit" variante="primario" disabled={salvando}>
          {salvando ? t("salvando") : t("salvar")}
        </Botao>
      </div>
    </form>
  );
}
