"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

type StatusDaImportacao =
  | "WAITING"
  | "RECEIVED"
  | "FETCHING"
  | "SAVING"
  | "DONE"
  | "FAILED";

type Estado = {
  status: StatusDaImportacao;
  errorCode: string | null;
  pullsRead: number;
  pullsNew: number | null;
  pullsKnown: number | null;
};

type Sessao = {
  // O código só existe aqui, na memória da página (no banco fica só o hash)
  codigo: string;
  comando: string;
  expiraEm: number;
};

const classeDoBotao =
  "h-10 rounded-full bg-cartao-2 px-4 text-sm font-semibold text-texto disabled:opacity-60";
const classeDoBotaoNoPainel =
  "h-10 rounded-full bg-cartao px-4 text-sm font-semibold text-texto disabled:opacity-60";

export function ImportadorDeHistorico({ accountId }: { accountId: number }) {
  const t = useTranslations("Gacha");
  const router = useRouter();

  const [aberto, setAberto] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [erroDeCriacao, setErroDeCriacao] = useState<string | null>(null);
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [venceu, setVenceu] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const terminou =
    estado?.status === "DONE" || estado?.status === "FAILED" || venceu;

  // Enquanto a importação não termina, pergunta o andamento a cada 2 segundos
  useEffect(() => {
    if (!sessao || terminou) return;
    let ativo = true;

    async function consultar() {
      if (!sessao) return;
      try {
        const resposta = await fetch("/api/gacha/importar/estado", {
          headers: { "x-codigo": sessao.codigo },
          cache: "no-store",
        });
        if (!resposta.ok) return;
        const dados = (await resposta.json()) as Estado;
        if (!ativo) return;
        setEstado(dados);
        if (dados.status === "WAITING" && Date.now() > sessao.expiraEm) {
          setVenceu(true);
        }
        // Atualiza as partes da página que vêm do servidor
        if (dados.status === "DONE") router.refresh();
      } catch {
        // Falha de rede passageira: tenta de novo na próxima volta
      }
    }

    const intervalo = setInterval(consultar, 2000);
    return () => {
      ativo = false;
      clearInterval(intervalo);
    };
  }, [sessao, terminou, router]);

  async function gerar() {
    setGerando(true);
    setErroDeCriacao(null);
    setEstado(null);
    setVenceu(false);
    setSessao(null);
    setCopiado(false);
    try {
      const resposta = await fetch("/api/gacha/importar/criar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId }),
      });
      if (resposta.status === 429) {
        setErroDeCriacao(t("importarErroLimiteSessoes"));
        return;
      }
      if (!resposta.ok) {
        setErroDeCriacao(t("importarErroGeral"));
        return;
      }
      const dados = (await resposta.json()) as {
        codigo: string;
        expiraEm: string;
      };
      setSessao({
        codigo: dados.codigo,
        comando: `& ([scriptblock]::Create((irm "${window.location.origin}/api/gacha/importar/script"))) -Codigo "${dados.codigo}"`,
        expiraEm: new Date(dados.expiraEm).getTime(),
      });
    } catch {
      setErroDeCriacao(t("importarErroGeral"));
    } finally {
      setGerando(false);
    }
  }

  async function copiar() {
    if (!sessao) return;
    try {
      await navigator.clipboard.writeText(sessao.comando);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Sem permissão para a área de transferência: o texto continua selecionável
    }
  }

  function fechar() {
    setAberto(false);
    setSessao(null);
    setEstado(null);
    setVenceu(false);
    setErroDeCriacao(null);
    setCopiado(false);
  }

  function textoDoErro(codigo: string | null): string {
    switch (codigo) {
      case "chave-expirada":
        return t("importarErroChaveExpirada");
      case "chave-invalida":
        return t("importarErroChaveInvalida");
      case "limite":
        return t("importarErroLimiteHoyo");
      case "indisponivel":
        return t("importarErroIndisponivel");
      case "resposta-invalida":
        return t("importarErroRespostaInvalida");
      case "sem-pulls":
        return t("importarErroSemPulls");
      case "link-invalido":
        return t("importarErroLinkInvalido");
      case "uid-diferente":
        return t("importarErroUidDiferente");
      default:
        return t("importarErroInterno");
    }
  }

  function textoDoEstado(): string | null {
    if (!sessao) return null;
    if (venceu) return t("importarVenceu");
    switch (estado?.status) {
      case undefined:
      case "WAITING":
        return t("importarAguardando");
      case "RECEIVED":
        return t("importarRecebido");
      case "FETCHING":
        return t("importarBaixando", { n: estado.pullsRead });
      case "SAVING":
        return t("importarGravando", { n: estado.pullsRead });
      case "DONE":
        return t("importarConcluido", {
          novos: estado.pullsNew ?? 0,
          conhecidos: estado.pullsKnown ?? 0,
        });
      case "FAILED":
        return textoDoErro(estado.errorCode);
    }
  }

  if (!aberto) {
    return (
      <div>
        <button
          type="button"
          onClick={() => setAberto(true)}
          className={classeDoBotao}
        >
          {t("importarBotao")}
        </button>
      </div>
    );
  }

  const textoDeStatus = textoDoEstado();
  const deuErro = estado?.status === "FAILED" || venceu;

  return (
    <div className="flex flex-col gap-3 rounded-cartao bg-cartao-2 p-4">
      <h3 className="font-display text-lg font-bold">{t("importarTitulo")}</h3>

      <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
        <li>{t("importarPasso1")}</li>
        <li>{t("importarPasso2")}</li>
        <li>{t("importarPasso3")}</li>
        <li>{t("importarPasso4")}</li>
      </ol>

      <p className="text-xs text-texto-suave">{t("importarAviso")}</p>

      {!sessao && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={gerar}
            disabled={gerando}
            className={classeDoBotaoNoPainel}
          >
            {gerando ? t("importarGerando") : t("importarGerar")}
          </button>
          <button
            type="button"
            onClick={fechar}
            disabled={gerando}
            className={classeDoBotaoNoPainel}
          >
            {t("importarFechar")}
          </button>
        </div>
      )}

      {erroDeCriacao && (
        <p role="alert" className="text-xs font-semibold text-destaque">
          {erroDeCriacao}
        </p>
      )}

      {sessao && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold tracking-wide text-texto-suave uppercase">
            {t("importarComandoRotulo")}
          </p>
          <code className="block rounded-lg bg-cartao p-3 text-xs break-all select-all">
            {sessao.comando}
          </code>
          <p className="text-xs text-texto-suave">{t("importarValidade")}</p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copiar}
              className={classeDoBotaoNoPainel}
            >
              {copiado ? t("importarCopiado") : t("importarCopiar")}
            </button>
            {terminou && (
              <button
                type="button"
                onClick={gerar}
                disabled={gerando}
                className={classeDoBotaoNoPainel}
              >
                {t("importarNovoComando")}
              </button>
            )}
            <button
              type="button"
              onClick={fechar}
              className={classeDoBotaoNoPainel}
            >
              {t("importarFechar")}
            </button>
          </div>

          {textoDeStatus && (
            <p
              role="status"
              aria-live="polite"
              className={`text-sm font-semibold ${deuErro ? "text-destaque" : ""}`}
            >
              {textoDeStatus}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
