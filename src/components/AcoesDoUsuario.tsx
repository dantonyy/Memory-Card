"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  definirBloqueio,
  desconectarUsuario,
  gerarSenhaTemporaria,
  trocarEmail,
} from "@/lib/acoes-usuarios";

const classeBotao =
  "min-h-11 rounded-full bg-cartao px-4 text-sm font-semibold disabled:opacity-60";

type Confirmar = "senha" | "desconectar" | "bloquear" | null;

export function AcoesDoUsuario({
  pessoaId,
  nome,
  email,
  bloqueada,
}: {
  pessoaId: string;
  nome: string;
  email: string;
  bloqueada: boolean;
}) {
  const t = useTranslations("Usuarios");
  const [aberto, setAberto] = useState(false);
  const [confirmando, setConfirmando] = useState<Confirmar>(null);
  const [novoEmail, setNovoEmail] = useState(email);
  // Fica só na tela: saindo da página, não dá para ver de novo
  const [senha, setSenha] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  // Dois toques: o primeiro só pede confirmação
  function pedir(acao: Confirmar, fazer: () => Promise<void>) {
    if (confirmando !== acao) {
      setConfirmando(acao);
      return;
    }
    setConfirmando(null);
    iniciar(async () => {
      await fazer().catch(() => {
        toast.error(t("erro"));
      });
    });
  }

  const gerar = async () => {
    const resultado = await gerarSenhaTemporaria(pessoaId);
    if (resultado.ok) setSenha(resultado.senha);
    else toast.error(t("erro"));
  };
  const desconectar = async () => {
    const { ok } = await desconectarUsuario(pessoaId);
    if (ok) toast.success(t("desconectado", { nome }));
    else toast.error(t("erro"));
  };
  const bloquear = async () => {
    const { ok } = await definirBloqueio(pessoaId, !bloqueada);
    if (ok) toast.success(t(bloqueada ? "desbloqueado" : "bloqueado", { nome }));
    else toast.error(t("erro"));
  };

  function salvarEmail(evento: React.FormEvent) {
    evento.preventDefault();
    iniciar(async () => {
      const resultado = await trocarEmail(pessoaId, novoEmail).catch(() => ({
        ok: false as const,
        erro: "negado" as const,
      }));
      if (resultado.ok) toast.success(t("emailTrocado"));
      else toast.error(t(`erroEmail.${resultado.erro}`));
    });
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(senha ?? "");
      toast.success(t("copiada"));
    } catch {
      toast.error(t("erro"));
    }
  }

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className={`${classeBotao} self-start`}
      >
        {t("gerenciar")}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 border-t border-borda pt-3">
      <form onSubmit={salvarEmail} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          required
          value={novoEmail}
          onChange={(evento) => setNovoEmail(evento.target.value)}
          aria-label={t("email")}
          className="min-h-11 w-full min-w-0 rounded-full border border-borda bg-fundo px-4 text-sm text-texto"
        />
        <button
          type="submit"
          disabled={enviando || novoEmail.trim().toLowerCase() === email}
          className={`${classeBotao} shrink-0`}
        >
          {t("trocarEmail")}
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={enviando}
          onClick={() => pedir("senha", gerar)}
          className={classeBotao}
        >
          {t(confirmando === "senha" ? "confirmarSenha" : "senhaTemporaria")}
        </button>
        <button
          type="button"
          disabled={enviando}
          onClick={() => pedir("desconectar", desconectar)}
          className={classeBotao}
        >
          {t(confirmando === "desconectar" ? "confirmar" : "desconectar")}
        </button>
        <button
          type="button"
          disabled={enviando}
          onClick={() => pedir("bloquear", bloquear)}
          className={classeBotao}
        >
          {t(
            confirmando === "bloquear"
              ? "confirmar"
              : bloqueada
                ? "desbloquear"
                : "bloquear",
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setAberto(false);
            setConfirmando(null);
            setSenha(null);
          }}
          className="min-h-11 px-3 text-sm font-semibold text-texto-suave underline"
        >
          {t("fechar")}
        </button>
      </div>

      {senha && (
        <div className="flex flex-col gap-2 rounded-xl border border-primaria p-3">
          <p className="text-xs text-texto-suave">{t("senhaAviso")}</p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="text-lg font-bold break-all select-all">
              {senha}
            </code>
            <button type="button" onClick={copiar} className={classeBotao}>
              {t("copiar")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
