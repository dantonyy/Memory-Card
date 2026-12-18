"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";

// Busca dentro da biblioteca de um perfil. O texto vai para a URL (?q=...),
// então o servidor faz a busca e o link pode ser compartilhado.
export function BuscaNaBiblioteca({
  rota,
  inicial,
  ordem,
  aurora = false,
  status,
  visual = false,
}: {
  rota: string;
  inicial: string;
  // Só vem preenchida quando é diferente da ordem padrão
  ordem?: string;
  // Biblioteca da própria pessoa (/biblioteca): campo de vidro com lupa, sem ?aba
  aurora?: boolean;
  status?: string;
  // Só o visual de vidro com lupa (mantém o ?aba=biblioteca do perfil)
  visual?: boolean;
}) {
  const comVisual = aurora || visual;
  const t = useTranslations(aurora ? "Biblioteca" : "PerfilPublico");
  const router = useRouter();
  const [texto, setTexto] = useState(inicial);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(espera.current), []);

  function buscar(valor: string) {
    clearTimeout(espera.current);
    const parametros = new URLSearchParams(aurora ? {} : { aba: "biblioteca" });
    if (status) parametros.set("status", status);
    if (valor.trim()) parametros.set("q", valor.trim());
    if (ordem) parametros.set("ordem", ordem);
    const texto = parametros.toString();
    router.replace(texto ? `${rota}?${texto}` : rota, { scroll: false });
  }

  return (
    <form
      role="search"
      onSubmit={(evento) => {
        evento.preventDefault();
        buscar(texto);
      }}
      className={
        aurora
          ? "relative w-full min-w-0 sm:w-[280px]"
          : visual
            ? "relative w-full min-w-0 sm:w-[280px] md:flex-none"
            : "min-w-0 flex-1"
      }
    >
      {comVisual && (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-texto-suave"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
      )}
      <input
        type="search"
        value={texto}
        maxLength={60}
        onChange={(evento) => {
          const valor = evento.target.value;
          setTexto(valor);
          // Espera a pessoa parar de digitar antes de buscar
          clearTimeout(espera.current);
          espera.current = setTimeout(() => buscar(valor), 350);
        }}
        aria-label={aurora ? t("buscar") : t("buscarNaBiblioteca")}
        placeholder={aurora ? t("buscar") : t("buscarNaBiblioteca")}
        className={
          comVisual
            ? "h-11 w-full min-w-0 rounded-controle border border-luz bg-vidro pr-3.5 pl-10 text-sm text-texto backdrop-blur-xl placeholder:text-texto-suave focus-visible:ring-2 focus-visible:ring-primaria-clara"
            : "h-11 w-full min-w-0 rounded-full bg-cartao px-5 text-sm text-texto shadow-suave"
        }
      />
    </form>
  );
}
