"use client";

import { useTranslations } from "next-intl";
import { authClient } from "@/lib/auth-client";
import { IconePixel } from "./IconePixel";

type Tema = "light" | "dark";

export function ToggleTema() {
  const t = useTranslations("Tema");
  const { data: sessao } = authClient.useSession();

  function escolher(tema: Tema) {
    document.documentElement.dataset.theme = tema;
    try {
      localStorage.setItem("tema", tema);
    } catch {
      // navegador bloqueou o armazenamento: o tema vale só até recarregar
    }
    // Logada: guarda também na conta, para acompanhar a pessoa em outros dispositivos
    if (sessao) {
      void authClient.updateUser({ modo: tema });
    }
  }

  return (
    <div
      role="group"
      aria-label={t("rotulo")}
      className="vidro flex rounded-full border border-luz p-1"
    >
      <button
        type="button"
        onClick={() => escolher("light")}
        aria-label={t("claro")}
        className="flex h-8 w-9 items-center justify-center rounded-full bg-primaria text-sobre-primaria dark:bg-transparent dark:text-texto-suave"
      >
        <IconePixel nome="sol" tamanho={18} />
      </button>
      <button
        type="button"
        onClick={() => escolher("dark")}
        aria-label={t("escuro")}
        className="flex h-8 w-9 items-center justify-center rounded-full text-texto-suave dark:bg-primaria dark:text-sobre-primaria"
      >
        <IconePixel nome="lua" tamanho={18} />
      </button>
    </div>
  );
}
