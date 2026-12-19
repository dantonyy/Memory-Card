"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import {
  abrirNotificacoes,
  contarNotificacoesNovas,
  type ItemDeNotificacao,
} from "@/lib/acoes-notificacoes";
import { contarPedidosPendentes } from "@/lib/acoes-pedidos";
import { Link, usePathname } from "@/i18n/navigation";
import { IconePixel } from "./IconePixel";

// Sino do topo: pedidos para seguir que esperam resposta, respostas às suas
// publicações e marcações com @.
// "topo": o painel abre para baixo (celular). "barra": abre para a direita, na barra lateral.
export function Notificacoes({
  variante = "topo",
}: {
  variante?: "topo" | "barra";
}) {
  const t = useTranslations("Notificacoes");
  const { data: sessao } = authClient.useSession();
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const [pedidos, setPedidos] = useState(0);
  const [novas, setNovas] = useState(0);
  const [lista, setLista] = useState<ItemDeNotificacao[]>([]);
  const [estado, setEstado] = useState<"carregando" | "erro" | "pronto">(
    "pronto",
  );
  const raiz = useRef<HTMLDivElement>(null);
  const idDaPessoa = sessao?.user.id;

  // Atualiza o número ao entrar, ao trocar de página, ao voltar para a aba e quando
  // alguém responde um pedido (evento disparado pelos botões Aceitar/Recusar)
  useEffect(() => {
    if (!idDaPessoa) return;
    let ativo = true;

    function atualizar() {
      contarPedidosPendentes().then((total) => {
        if (ativo) setPedidos(total);
      });
      contarNotificacoesNovas().then((total) => {
        if (ativo) setNovas(total);
      });
    }

    atualizar();
    window.addEventListener("focus", atualizar);
    window.addEventListener("pedidos-mudaram", atualizar);
    return () => {
      ativo = false;
      window.removeEventListener("focus", atualizar);
      window.removeEventListener("pedidos-mudaram", atualizar);
    };
  }, [idDaPessoa, pathname]);

  useEffect(() => {
    if (!aberto) return;

    function aoClicarFora(evento: MouseEvent) {
      if (raiz.current && !raiz.current.contains(evento.target as Node)) {
        setAberto(false);
      }
    }
    function aoApertarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAberto(false);
    }

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoApertarTecla);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoApertarTecla);
    };
  }, [aberto]);

  const total = idDaPessoa ? pedidos + novas : 0;

  function alternar() {
    setAberto(!aberto);
    // Abrir o sino marca as publicações como vistas
    if (!aberto && idDaPessoa) {
      setEstado("carregando");
      abrirNotificacoes()
        .then((itens) => {
          setLista(itens);
          setNovas(0);
          setEstado("pronto");
        })
        // Erro não pode parecer "nada novo"
        .catch(() => setEstado("erro"));
    }
  }

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        aria-label={total > 0 ? t("abrirComNovas", { total }) : t("abrir")}
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={alternar}
        className="relative flex size-11 items-center justify-center rounded-controle border border-luz bg-vidro text-texto backdrop-blur-xl"
      >
        <IconePixel nome="sino" tamanho={20} />
        {total > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#be185d] px-1 text-[11px] font-bold text-white"
          >
            {total > 9 ? "9+" : total}
          </span>
        )}
      </button>

      {aberto && (
        <div
          role="dialog"
          aria-label={t("titulo")}
          className={`absolute z-50 w-72 rounded-2xl border border-luz bg-fundo/95 backdrop-blur-2xl p-3 shadow-[0_12px_32px_var(--sombra)] ${
            variante === "barra"
              ? "bottom-0 left-full ml-4"
              : "top-full right-0 mt-3"
          }`}
        >
          <p className="px-1 pb-2 text-sm font-semibold">{t("titulo")}</p>

          {!sessao ? (
            <p className="px-1 py-2 text-sm text-texto-suave">
              {t("entrarParaVer")}
            </p>
          ) : (
            <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
              {pedidos > 0 && (
                <Link
                  href="/configuracoes?secao=privacidade"
                  onClick={() => setAberto(false)}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-white/[.06] px-3 text-sm font-semibold text-texto"
                >
                  <span>{t("pedidos", { total: pedidos })}</span>
                  <span className="text-primaria-clara">{t("ver")}</span>
                </Link>
              )}
              {lista.map((item) => (
                <Link
                  key={item.chave}
                  href={item.destino}
                  onClick={() => setAberto(false)}
                  className={`flex min-h-11 flex-col justify-center rounded-xl px-3 py-2 text-sm ${
                    item.nova ? "bg-white/[.06]" : ""
                  }`}
                >
                  <span className="font-semibold text-texto">
                    {t(`tipo.${item.tipo}`, { nome: item.nome })}
                  </span>
                  <span className="truncate text-xs text-texto-suave">
                    {item.trecho}
                  </span>
                </Link>
              ))}
              {(estado !== "pronto" ||
                (pedidos === 0 && lista.length === 0)) && (
                <p className="px-1 py-2 text-sm text-texto-suave">
                  {t(
                    estado === "carregando"
                      ? "carregando"
                      : estado === "erro"
                        ? "erro"
                        : "semNovidades",
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
