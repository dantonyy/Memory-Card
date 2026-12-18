"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ImportarDoPaimon } from "./ImportarDoPaimon";
import { ImportarDoStarRailStation } from "./ImportarDoStarRailStation";
import { ImportarDoWuwaTracker } from "./ImportarDoWuwaTracker";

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

export function ImportadorDeHistorico({
  accountId,
  jogo = "GENSHIN",
  iniciarAberto = false,
  aoFechar,
}: {
  accountId: number;
  // Qual jogo importar (muda o script e o passo 1 do passo a passo)
  jogo?: "GENSHIN" | "HSR" | "ZZZ" | "WUWA";
  // Já começa com o passo a passo aberto (usado dentro de uma janela)
  iniciarAberto?: boolean;
  // Chamado quando a pessoa fecha o painel
  aoFechar?: () => void;
}) {
  const t = useTranslations("Gacha");
  const router = useRouter();

  const [aberto, setAberto] = useState(iniciarAberto);
  const [gerando, setGerando] = useState(false);
  const [erroDeCriacao, setErroDeCriacao] = useState<string | null>(null);
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [venceu, setVenceu] = useState(false);
  const [copiado, setCopiado] = useState(false);
  // Para avisar o fim da importação uma vez só
  const avisouFim = useRef(false);
  const dialogo = useRef<HTMLDialogElement>(null);

  const terminou =
    estado?.status === "DONE" || estado?.status === "FAILED" || venceu;
  // Esperando a pessoa colar o comando no PowerShell
  const esperando =
    sessao !== null &&
    !terminou &&
    (estado === null || estado.status === "WAITING");
  // O servidor já recebeu o link e está baixando ou gravando
  const emAndamento = sessao !== null && !terminou && !esperando;

  // Etapa em destaque na janela: 0 comando, 1 baixar, 2 gravar, 3 tudo pronto
  const etapaAtual =
    estado?.status === "DONE"
      ? 3
      : estado?.status === "SAVING"
        ? 2
        : estado?.status === "FETCHING" || estado?.status === "RECEIVED"
          ? 1
          : 0;
  const etapas = [
    t("importarEtapaComando"),
    t("importarEtapaBaixar"),
    t("importarEtapaGravar"),
  ];

  // <dialog> aberto com showModal() bloqueia o resto da página enquanto a importação roda
  useEffect(() => {
    const el = dialogo.current;
    if (sessao && el && !el.open) el.showModal();
  }, [sessao]);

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
        if (dados.status === "DONE" && !avisouFim.current) {
          avisouFim.current = true;
          toast.success(
            t("importarConcluido", {
              novos: dados.pullsNew ?? 0,
              conhecidos: dados.pullsKnown ?? 0,
            }),
            { duration: 8000 },
          );
        }
        if (dados.status === "FAILED" && !avisouFim.current) {
          avisouFim.current = true;
          toast.error(textoDoErro(dados.errorCode), { duration: 10000 });
        }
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessao, terminou, router]);

  async function gerar() {
    setGerando(true);
    setErroDeCriacao(null);
    setEstado(null);
    setVenceu(false);
    setSessao(null);
    setCopiado(false);
    avisouFim.current = false;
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
        comando: `& ([scriptblock]::Create((irm "${window.location.origin}/api/gacha/importar/script?jogo=${jogo}"))) -Codigo "${dados.codigo}"`,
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
    aoFechar?.();
  }

  function textoDoErro(codigo: string | null): string {
    switch (codigo) {
      case "chave-expirada":
        return t(
          jogo === "WUWA"
            ? "importarErroChaveExpiradaWuwa"
            : "importarErroChaveExpirada",
        );
      case "chave-invalida":
        return t("importarErroChaveInvalida");
      case "limite":
        return t("importarErroLimiteHoyo");
      case "indisponivel":
        return t(
          jogo === "WUWA"
            ? "importarErroIndisponivelWuwa"
            : "importarErroIndisponivel",
        );
      case "resposta-invalida":
        return t(
          jogo === "WUWA"
            ? "importarErroRespostaInvalidaWuwa"
            : "importarErroRespostaInvalida",
        );
      case "servidor-desconhecido":
        return t("importarErroServidor");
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
        <li>
          {t(
            jogo === "HSR"
              ? "importarPasso1Hsr"
              : jogo === "ZZZ"
                ? "importarPasso1Zzz"
                : jogo === "WUWA"
                  ? "importarPasso1Wuwa"
                  : "importarPasso1",
          )}
        </li>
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

      {jogo === "GENSHIN" && !sessao && (
        <ImportarDoPaimon accountId={accountId} />
      )}
      {jogo === "HSR" && !sessao && (
        <ImportarDoStarRailStation accountId={accountId} />
      )}
      {jogo === "WUWA" && !sessao && (
        <ImportarDoWuwaTracker accountId={accountId} />
      )}

      {sessao && (
        <dialog
          ref={dialogo}
          onCancel={(evento) => {
            // Durante o download e a gravação o Esc não fecha: a pessoa acompanha até o fim
            if (emAndamento) evento.preventDefault();
            else fechar();
          }}
          aria-labelledby="titulo-importacao"
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-cartao border border-borda bg-cartao p-6 text-texto shadow-suave backdrop:bg-black/70 backdrop:backdrop-blur-sm"
        >
          <div className="flex flex-col gap-5">
            <h2
              id="titulo-importacao"
              className="font-display text-xl font-bold"
            >
              {t("importarModalTitulo")}
            </h2>

            <ol className="flex flex-col gap-2 text-sm">
              {etapas.map((nome, indice) => {
                const feita = indice < etapaAtual;
                const atual = indice === etapaAtual && !terminou;
                return (
                  <li
                    key={nome}
                    aria-current={atual ? "step" : undefined}
                    className={`flex items-center gap-2 ${
                      atual
                        ? "font-semibold text-texto"
                        : feita
                          ? "text-texto"
                          : "text-texto-suave"
                    }`}
                  >
                    <span aria-hidden="true" className="w-4 text-center">
                      {feita ? "✓" : atual ? "●" : "○"}
                    </span>
                    {nome}
                  </li>
                );
              })}
            </ol>

            {esperando && (
              <div className="flex flex-col gap-3">
                <p
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-3 text-base font-semibold"
                >
                  <span
                    aria-hidden="true"
                    className="size-5 shrink-0 animate-spin rounded-full border-2 border-borda border-t-primaria motion-reduce:animate-none"
                  />
                  {t("importarModalInstrucao")}
                </p>
                <p className="text-xs font-bold tracking-wide text-texto-suave uppercase">
                  {t("importarComandoRotulo")}
                </p>
                <code className="block rounded-lg bg-cartao-2 p-3 text-xs break-all select-all">
                  {sessao.comando}
                </code>
                <p className="text-xs text-texto-suave">
                  {t("importarValidade")}
                </p>
              </div>
            )}

            {emAndamento && (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-center gap-3 py-2 text-center"
              >
                <span
                  aria-hidden="true"
                  className="size-12 animate-spin rounded-full border-4 border-borda border-t-primaria motion-reduce:animate-none"
                />
                <p className="font-display text-4xl font-bold tabular-nums">
                  {(estado?.pullsRead ?? 0).toLocaleString()}
                </p>
                <p className="text-sm font-semibold">
                  {estado?.status === "RECEIVED"
                    ? t("importarRecebido")
                    : estado?.status === "SAVING"
                      ? t("importarModalGravando")
                      : t("importarModalLidos")}
                </p>
                <p className="text-xs text-texto-suave">
                  {t("importarModalNaoFeche")}
                </p>
              </div>
            )}

            {terminou && textoDeStatus && (
              <p
                role="status"
                aria-live="polite"
                className={`text-base font-semibold ${deuErro ? "text-destaque" : ""}`}
              >
                {textoDeStatus}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {esperando && (
                <button
                  type="button"
                  onClick={copiar}
                  className={classeDoBotaoNoPainel}
                >
                  {copiado ? t("importarCopiado") : t("importarCopiar")}
                </button>
              )}
              {terminou && deuErro && (
                <button
                  type="button"
                  onClick={gerar}
                  disabled={gerando}
                  className={classeDoBotaoNoPainel}
                >
                  {t("importarNovoComando")}
                </button>
              )}
              {!emAndamento && (
                <button
                  type="button"
                  onClick={fechar}
                  className={classeDoBotaoNoPainel}
                >
                  {esperando ? t("importarCancelar") : t("importarFechar")}
                </button>
              )}
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
