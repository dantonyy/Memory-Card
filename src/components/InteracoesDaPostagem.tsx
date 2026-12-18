"use client";

import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { iconesDoJogo, type IconeParaEscolher } from "@/lib/acoes-icones";
import { alternarVoto, criarResposta } from "@/lib/acoes-postagens";
import { marcadorDeIcone, TAMANHO_DA_RESPOSTA } from "@/lib/postagens";
import { ApagarPostagem } from "./ApagarPostagem";
import { classesDoBotao } from "./ui/Botao";
import { CampoComMencoes, type ControleDoCampo } from "./CampoComMencoes";
import { CompartilharPostagem } from "./CompartilharPostagem";
import { Denunciar } from "./Denunciar";
import { SeletorDeIcones } from "./SeletorDeIcones";

export type RespostaDesenhada = {
  id: number;
  // Resposta de cima, quando esta faz parte de um fio
  parentId: number | null;
  nome: string;
  // Nome de usuário para marcar ao responder (vazio se for eu)
  marcar: string | null;
  podeApagar: boolean;
  podeDenunciar: boolean;
  avatar: ReactNode;
  conteudo: ReactNode;
};

// O nosso memory card: fica preenchido quando a pessoa guardou
function IconeDoCartao({ cheio }: { cheio: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M7 3h8l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
        fill={cheio ? "currentColor" : "none"}
      />
      {/* Os contatos: mudam de cor quando o cartão está preenchido */}
      <path
        d="M9 6v3M12 6v3M15 8v1"
        className={cheio ? "stroke-primaria" : undefined}
      />
    </svg>
  );
}

// Guardar, responder e compartilhar uma publicação
export function InteracoesDaPostagem({
  postId,
  gameId,
  votos,
  votei,
  logado,
  marcarAutor,
  respostas,
  abertaNoInicio = false,
  podeCompartilhar,
}: {
  postId: number;
  // Jogo da publicação: dele vêm os ícones para usar na resposta
  gameId: number | null;
  votos: number;
  votei: boolean;
  logado: boolean;
  marcarAutor: string | null;
  respostas: RespostaDesenhada[];
  abertaNoInicio?: boolean;
  // Falso em perfil privado: o link não abriria para quem recebe
  podeCompartilhar: boolean;
}) {
  const t = useTranslations("Comunidade");
  const prefixo = marcarAutor ? `@${marcarAutor} ` : "";
  const [aberta, setAberta] = useState(abertaNoInicio);
  const [texto, setTexto] = useState(prefixo);
  const campo = useRef<ControleDoCampo>(null);
  const [dadosDeIcones, setDadosDeIcones] = useState<{
    gameId: number;
    lista: IconeParaEscolher[];
  } | null>(null);

  // Só busca os ícones quando as respostas estão abertas
  useEffect(() => {
    if (!aberta || gameId === null) return undefined;
    let ativo = true;
    iconesDoJogo(gameId)
      .then((lista) => {
        if (ativo) setDadosDeIcones({ gameId, lista });
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [aberta, gameId]);
  const icones =
    gameId !== null && dadosDeIcones?.gameId === gameId
      ? dadosDeIcones.lista
      : [];
  const [enviando, iniciar] = useTransition();
  // A resposta que estou respondendo (vazio = respondendo a publicação)
  const [alvo, setAlvo] = useState<RespostaDesenhada | null>(null);
  const [votando, iniciarVoto] = useTransition();
  // O botão muda na hora; se o servidor falhar, volta sozinho
  const [voto, votarNaTela] = useOptimistic({ votos, votei });

  function votar() {
    if (!logado) {
      toast.error(t("entrarParaVotar"));
      return;
    }
    iniciarVoto(async () => {
      votarNaTela({
        votos: voto.votos + (voto.votei ? -1 : 1),
        votei: !voto.votei,
      });
      const resultado = await alternarVoto(postId).catch(() => ({ ok: false }));
      if (!resultado.ok) toast.error(t("erro"));
    });
  }

  // Se a resposta de cima sumiu (apagada ou ocultada), a de baixo vira principal
  const ids = new Set(respostas.map((resposta) => resposta.id));
  const temPai = (resposta: RespostaDesenhada) =>
    resposta.parentId !== null && ids.has(resposta.parentId);
  const principais = respostas.filter((resposta) => !temPai(resposta));
  const filhas = (id: number) =>
    respostas.filter((resposta) => resposta.parentId === id);

  function responderA(resposta: RespostaDesenhada) {
    setAlvo(resposta);
    setTexto(resposta.marcar ? `@${resposta.marcar} ` : "");
  }

  function cancelar() {
    setAlvo(null);
    setTexto(prefixo);
  }

  function responder(evento: React.FormEvent) {
    evento.preventDefault();
    if (!texto.trim()) return;
    iniciar(async () => {
      const resultado = await criarResposta(
        postId,
        texto,
        alvo?.id ?? null,
      ).catch(() => ({
        ok: false as const,
        erro: "invalido" as const,
      }));
      if (resultado.ok) {
        cancelar();
        toast.success(t("respondido"));
      } else {
        toast.error(t(resultado.erro === "devagar" ? "devagar" : "erro"));
      }
    });
  }

  // Uma resposta: foto, balão e o "Responder"
  const cartao = (resposta: RespostaDesenhada) => (
    <div className="flex items-start gap-2.5">
      {resposta.avatar}
      <div className="flex min-w-0 flex-1 flex-col items-start">
        {/* O balão da resposta, com a lixeira e a bandeira no canto */}
        <div className="flex w-full items-start gap-1 rounded-2xl rounded-tl-sm border border-white/[.08] bg-white/5 py-2.5 pr-1 pl-3.5">
          <div className="min-w-0 flex-1">{resposta.conteudo}</div>
          <div className="-mt-2 flex">
            {resposta.podeDenunciar && (
              <Denunciar postId={postId} replyId={resposta.id} />
            )}
            {resposta.podeApagar && (
              <ApagarPostagem id={resposta.id} resposta />
            )}
          </div>
        </div>
        {logado && (
          <button
            type="button"
            onClick={() => responderA(resposta)}
            className="min-h-8 px-3.5 text-xs font-semibold text-texto-suave hover:text-texto"
          >
            {t("responder")}
          </button>
        )}
      </div>
    </div>
  );

  // Fica no fim (respondendo a publicação) ou dentro do fio (respondendo alguém)
  const formulario = (
    <form onSubmit={responder} className="flex flex-col gap-2">
      {alvo && (
        <p className="text-xs text-texto-suave">
          {t("respondendoA", { nome: alvo.nome })}
          {" · "}
          <button type="button" onClick={cancelar} className="underline">
            {t("cancelar")}
          </button>
        </p>
      )}
      <CampoComMencoes
        valor={texto}
        mudar={setTexto}
        controle={campo}
        icones={icones}
        maxLength={TAMANHO_DA_RESPOSTA}
        rows={2}
        aria-label={t("respostaRotulo")}
        placeholder={t("respostaExemplo")}
        className="w-full resize-y rounded-xl border border-luz bg-white/[.06] px-3 py-2 text-sm text-texto outline-none placeholder:text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria"
      />
      <SeletorDeIcones
        icones={icones}
        inserir={(icone) => campo.current?.inserir(marcadorDeIcone(icone.id))}
      />
      <button
        type="submit"
        disabled={enviando || !texto.trim()}
        className={`${classesDoBotao({ variante: "primario", tamanho: "compacto" })} self-end disabled:opacity-60`}
      >
        {t("responder")}
      </button>
    </form>
  );

  const classeBotao =
    "flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={votar}
          disabled={votando}
          aria-pressed={voto.votei}
          className={`${classeBotao} ${
            voto.votei
              ? "border border-primaria-clara/60 bg-primaria/40 text-texto"
              : "vidro border border-luz text-texto"
          }`}
        >
          <IconeDoCartao cheio={voto.votei} />
          {voto.votos === 0
            ? t("guardar")
            : t("guardaram", { total: voto.votos })}
        </button>
        <button
          type="button"
          onClick={() => setAberta(!aberta)}
          aria-expanded={aberta}
          className={`${classeBotao} vidro border border-luz text-texto`}
        >
          {t("respostas", { total: respostas.length })}
        </button>
        {podeCompartilhar && <CompartilharPostagem postId={postId} />}
      </div>

      {aberta && (
        // Linha separando e recuo: deixa claro que daqui para baixo são respostas
        <div className="mt-1 flex flex-col gap-4 border-t border-luz pt-4 pl-4 md:pl-10">
          {principais.map((principal) => {
            const fio = filhas(principal.id);
            const respondendoAqui =
              alvo !== null &&
              (alvo.id === principal.id ||
                fio.some((resposta) => resposta.id === alvo.id));

            return (
              <div key={principal.id} className="flex flex-col gap-3">
                {cartao(principal)}
                {(fio.length > 0 || respondendoAqui) && (
                  // O fio: recuado e com uma linha ligando à resposta de cima
                  <div className="ml-4 flex flex-col gap-3 border-l-2 border-luz pl-4 md:ml-5 md:pl-6">
                    {fio.map((resposta) => (
                      <div key={resposta.id}>{cartao(resposta)}</div>
                    ))}
                    {respondendoAqui && formulario}
                  </div>
                )}
              </div>
            );
          })}

          {!logado ? (
            <p className="text-sm text-texto-suave">{t("entrarParaResponder")}</p>
          ) : (
            alvo === null && formulario
          )}
        </div>
      )}
    </div>
  );
}
