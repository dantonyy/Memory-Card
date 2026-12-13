"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { meuPapel } from "@/lib/acoes-admin";
import { contarDenunciasPendentes } from "@/lib/acoes-moderacao";
import { authClient } from "@/lib/auth-client";
import { Link, useRouter } from "@/i18n/navigation";
import { Avatar } from "@/components/Avatar";
import { SeloDeCargo, type Papel } from "@/components/SeloDeCargo";
import { SeletorIdioma } from "@/components/SeletorIdioma";
import { ToggleTema } from "@/components/ToggleTema";

const itens = [
  {
    href: "/perfil",
    chave: "meuPerfil",
    icone: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
      </>
    ),
  },
  {
    href: "/configuracoes",
    chave: "configuracoes",
    icone: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
      </>
    ),
  },
];

function Icone({ children }: { children: React.ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function MenuUsuario() {
  const t = useTranslations("MenuUsuario");
  const tConfig = useTranslations("Configuracoes");
  const router = useRouter();
  const { data: sessao, isPending } = authClient.useSession();
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  // Guarda de quem é o cargo: se trocar de conta, o selo some sozinho
  const [cargo, setCargo] = useState<{ id: string; papel: Papel } | null>(null);
  const meuId = sessao?.user.id;
  const [pendentes, setPendentes] = useState(0);

  useEffect(() => {
    if (!meuId) return;
    meuPapel().then((papel) => setCargo({ id: meuId, papel }));
  }, [meuId]);

  // Conta de novo a cada vez que o menu abre
  useEffect(() => {
    if (!aberto) return;
    contarDenunciasPendentes().then(setPendentes);
  }, [aberto]);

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

  async function sair() {
    setAberto(false);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  if (isPending) {
    return (
      <div
        aria-hidden="true"
        className="size-10 animate-pulse rounded-xl bg-cartao"
      />
    );
  }

  if (!sessao) {
    return (
      <Link
        href="/entrar"
        className="flex h-10 items-center rounded-full bg-primaria px-5 text-sm font-semibold text-sobre-primaria shadow-suave"
      >
        {t("entrar")}
      </Link>
    );
  }

  const nome = sessao.user.name;
  const papel = cargo?.id === sessao.user.id ? cargo.papel : null;
  const identificacao = sessao.user.username
    ? `@${sessao.user.username}`
    : sessao.user.email;

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        aria-label={t("abrir")}
        aria-haspopup="menu"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
        className="flex min-h-10 items-center gap-2.5"
      >
        <Avatar
          image={sessao.user.image}
          nome={nome}
          borda={sessao.user.bordaDoAvatar}
          tamanho="pequeno"
        />
        <span className="hidden items-center gap-1 text-sm font-semibold lg:flex">
          <span className="max-w-32 truncate">{nome.split(" ")[0]}</span>
          <SeloDeCargo papel={papel} />
        </span>
      </button>

      {aberto && (
        <div
          role="menu"
          aria-label={t("titulo")}
          className="absolute top-full right-0 z-50 mt-3 w-64 rounded-cartao bg-cartao p-2 shadow-[0_12px_32px_var(--sombra)]"
        >
          <div role="presentation" className="px-2.5 py-2">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <span className="truncate">{nome}</span>
              <SeloDeCargo papel={papel} />
            </p>
            <p className="truncate text-xs text-texto-suave">{identificacao}</p>
          </div>

          <div className="mx-1 my-1 h-px bg-borda" />

          {itens.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              role="menuitem"
              onClick={() => setAberto(false)}
              className="flex h-11 items-center gap-2.5 rounded-xl px-2.5 text-[15px] font-semibold text-texto hover:bg-cartao-2"
            >
              <Icone>{item.icone}</Icone>
              {t(item.chave)}
            </Link>
          ))}

          <Link
            href="/pessoas"
            role="menuitem"
            onClick={() => setAberto(false)}
            className="flex h-11 items-center gap-2.5 rounded-xl px-2.5 text-[15px] font-semibold text-texto hover:bg-cartao-2"
          >
            <Icone>
              <circle cx="9" cy="8" r="4" />
              <path d="M2 21c0-4 3.5-6 7-6s7 2 7 6M17 4.5a4 4 0 0 1 0 7M18.5 15.5c2 .9 3.500 2.700 3.500 5.500" />
            </Icone>
            {t("pessoas")}
          </Link>

          <Link
            href="/denuncias"
            role="menuitem"
            onClick={() => setAberto(false)}
            className="flex h-11 items-center gap-2.5 rounded-xl px-2.5 text-[15px] font-semibold text-texto hover:bg-cartao-2"
          >
            <Icone>
              <path d="M12 9v4M12 17h.01M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z" />
            </Icone>
            {t("denuncias")}
          </Link>

          {papel && papel !== "USUARIO" && (
            <Link
              href="/moderacao"
              role="menuitem"
              onClick={() => setAberto(false)}
              className="flex h-11 items-center gap-2.5 rounded-xl px-2.5 text-[15px] font-semibold text-texto hover:bg-cartao-2"
            >
              <Icone>
                <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
              </Icone>
              {t("moderacao")}
              {pendentes > 0 && (
                <span className="ml-auto rounded-full bg-primaria px-2 text-xs font-bold text-sobre-primaria">
                  {pendentes}
                </span>
              )}
            </Link>
          )}

          {papel === "ADMIN" && (
            <Link
              href="/admin"
              role="menuitem"
              onClick={() => setAberto(false)}
              className="flex h-11 items-center gap-2.5 rounded-xl px-2.5 text-[15px] font-semibold text-texto hover:bg-cartao-2"
            >
              <Icone>
                <path d="M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6z" />
              </Icone>
              {t("admin")}
            </Link>
          )}

          <div className="mx-1 my-1.5 h-px bg-borda" />

          {/* Trocas rápidas: claro/escuro e idioma, sem sair da página */}
          <div
            role="presentation"
            className="flex min-h-12 items-center justify-between gap-3 px-2.5"
          >
            <span className="text-[15px] font-semibold">{tConfig("modo")}</span>
            <ToggleTema />
          </div>
          <div
            role="presentation"
            className="flex min-h-12 items-center justify-between gap-3 px-2.5"
          >
            <span className="text-[15px] font-semibold">{tConfig("idioma")}</span>
            <SeletorIdioma />
          </div>

          <div className="mx-1 my-1.5 h-px bg-borda" />

          <button
            type="button"
            role="menuitem"
            onClick={sair}
            className="flex h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-[15px] font-semibold text-primaria-clara hover:bg-cartao-2"
          >
            <Icone>
              <path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5" />
              <path d="M15 8l-4 4 4 4M11 12h9" />
            </Icone>
            {t("sair")}
          </button>
        </div>
      )}
    </div>
  );
}
