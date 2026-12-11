"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { buscarTemSenha, criarSenha } from "@/lib/acoes-senha";
import { authClient } from "@/lib/auth-client";

const classeCampo =
  "h-12 w-full rounded-xl border border-borda bg-cartao px-4 text-texto placeholder:text-texto-suave focus:border-primaria focus:outline-none disabled:opacity-60";

const MINIMO = 8;

// Acesso à conta (em Configurações > Geral): e-mail (só leitura por enquanto) e senha.
// Quem entrou só pelo Discord cria uma senha; quem já tem troca a senha pedindo a atual.
export function SegurancaDaConta() {
  const t = useTranslations("SegurancaDaConta");
  const { data: sessao } = authClient.useSession();
  const logado = Boolean(sessao);
  // null = ainda carregando
  const [temSenha, setTemSenha] = useState<boolean | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  // Muda a "key" do formulário para limpar os campos depois de salvar
  const [rodada, setRodada] = useState(0);

  useEffect(() => {
    if (!logado) return;
    let ativo = true;
    buscarTemSenha()
      .then((valor) => {
        if (ativo) setTemSenha(valor);
      })
      .catch(() => {
        if (ativo) setTemSenha(false);
      });
    return () => {
      ativo = false;
    };
  }, [logado]);

  if (!sessao) return null;

  async function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);

    const dados = new FormData(evento.currentTarget);
    const atual = String(dados.get("atual") ?? "");
    const nova = String(dados.get("nova") ?? "");
    const confirmar = String(dados.get("confirmar") ?? "");

    if (nova.length < MINIMO) {
      setErro(t("senhaCurta"));
      return;
    }
    if (nova !== confirmar) {
      setErro(t("senhasDiferentes"));
      return;
    }

    setSalvando(true);
    const aviso = toast.loading(t("salvando"));

    try {
      if (temSenha) {
        const { error } = await authClient.changePassword({
          currentPassword: atual,
          newPassword: nova,
          revokeOtherSessions: true,
        });
        if (error) {
          const mensagem =
            error.code === "INVALID_PASSWORD"
              ? t("senhaAtualErrada")
              : t("erroGenerico");
          setErro(mensagem);
          toast.error(mensagem, { id: aviso, duration: 8000 });
          return;
        }
        toast.success(t("avisoTrocada"), { id: aviso });
      } else {
        const resultado = await criarSenha(nova);
        if (!resultado.ok) {
          const mensagem =
            resultado.erro === "curta" ? t("senhaCurta") : t("erroGenerico");
          setErro(mensagem);
          toast.error(mensagem, { id: aviso, duration: 8000 });
          return;
        }
        setTemSenha(true);
        toast.success(t("avisoCriada"), { id: aviso, duration: 8000 });
      }
      setRodada((n) => n + 1);
    } catch {
      setErro(t("erroGenerico"));
      toast.error(t("erroGenerico"), { id: aviso, duration: 8000 });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section
      aria-labelledby="seguranca-titulo"
      className="flex flex-col gap-4"
    >
      <h2 id="seguranca-titulo" className="font-display text-2xl font-semibold">
        {t("titulo")}
      </h2>

      <div className="flex flex-col gap-1.5 text-sm font-semibold">
        {t("email")}
        <p className="flex h-12 items-center rounded-xl border border-borda bg-cartao-2 px-4 font-normal text-texto-suave">
          {sessao.user.email}
        </p>
        <span className="text-xs font-normal text-texto-suave">
          {t("emailAjuda")}
        </span>
      </div>

      {temSenha === null ? (
        <div
          aria-hidden="true"
          className="h-24 animate-pulse rounded-xl bg-cartao"
        />
      ) : (
        <form
          key={rodada}
          onSubmit={aoEnviar}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <h4 className="text-sm font-semibold">
              {temSenha ? t("trocarSenha") : t("criarSenha")}
            </h4>
            {!temSenha && (
              <p className="text-xs text-texto-suave">{t("semSenhaAjuda")}</p>
            )}
          </div>

          {temSenha && (
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {t("senhaAtual")}
              <input
                name="atual"
                type="password"
                required
                autoComplete="current-password"
                disabled={salvando}
                className={classeCampo}
              />
            </label>
          )}

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t("novaSenha")}
            <input
              name="nova"
              type="password"
              required
              minLength={MINIMO}
              maxLength={128}
              autoComplete="new-password"
              disabled={salvando}
              className={classeCampo}
            />
            <span className="text-xs font-normal text-texto-suave">
              {t("dicaSenha")}
            </span>
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t("confirmarSenha")}
            <input
              name="confirmar"
              type="password"
              required
              minLength={MINIMO}
              maxLength={128}
              autoComplete="new-password"
              disabled={salvando}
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
            className="h-12 rounded-full bg-primaria font-semibold text-sobre-primaria shadow-suave disabled:opacity-60"
          >
            {salvando
              ? t("salvando")
              : temSenha
                ? t("trocarSenha")
                : t("criarSenha")}
          </button>
        </form>
      )}
    </section>
  );
}
