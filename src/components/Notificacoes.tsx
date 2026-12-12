"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import { contarPedidosPendentes } from "@/lib/acoes-pedidos";
import { Link, usePathname } from "@/i18n/navigation";
import { IconePixel } from "./IconePixel";

// Sino do topo: mostra quantos pedidos para seguir esperam resposta e leva até eles.
// Hoje é a única notificação; outras entram nesta mesma lista depois.
export function Notificacoes() {
  const t = useTranslations("Notificacoes");
  const { data: sessao } = authClient.useSession();
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const [pedidos, setPedidos] = useState(0);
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

  const total = idDaPessoa ? pedidos : 0;

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        aria-label={total > 0 ? t("abrirComNovas", { total }) : t("abrir")}
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
        className="relative flex size-10 items-center justify-center rounded-full bg-cartao text-texto shadow-suave"
      >
        <IconePixel nome="sino" tamanho={20} />
        {total > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primaria px-1 text-[11px] font-bold text-sobre-primaria"
          >
            {total > 9 ? "9+" : total}
          </span>
        )}
      </button>

      {aberto && (
        <div
          role="dialog"
          aria-label={t("titulo")}
          className="absolute top-full right-0 z-50 mt-3 w-72 rounded-cartao bg-cartao p-3 shadow-[0_12px_32px_var(--sombra)]"
        >
          <p className="px-1 pb-2 text-sm font-semibold">{t("titulo")}</p>

          {!sessao ? (
            <p className="px-1 py-2 text-sm text-texto-suave">
              {t("entrarParaVer")}
            </p>
          ) : total === 0 ? (
            <p className="px-1 py-2 text-sm text-texto-suave">
              {t("semNovidades")}
            </p>
          ) : (
            <Link
              href="/configuracoes?secao=privacidade"
              onClick={() => setAberto(false)}
              className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-cartao-2 px-3 text-sm font-semibold text-texto"
            >
              <span>{t("pedidos", { total })}</span>
              <span className="text-primaria-clara">{t("ver")}</span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
