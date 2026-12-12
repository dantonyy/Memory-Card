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
}: {
  rota: string;
  inicial: string;
  // Só vem preenchida quando é diferente da ordem padrão
  ordem?: string;
}) {
  const t = useTranslations("PerfilPublico");
  const router = useRouter();
  const [texto, setTexto] = useState(inicial);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(espera.current), []);

  function buscar(valor: string) {
    clearTimeout(espera.current);
    const parametros = new URLSearchParams({ aba: "biblioteca" });
    if (valor.trim()) parametros.set("q", valor.trim());
    if (ordem) parametros.set("ordem", ordem);
    router.replace(`${rota}?${parametros}`, { scroll: false });
  }

  return (
    <form
      role="search"
      onSubmit={(evento) => {
        evento.preventDefault();
        buscar(texto);
      }}
      className="min-w-0 flex-1"
    >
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
        aria-label={t("buscarNaBiblioteca")}
        placeholder={t("buscarNaBiblioteca")}
        className="h-11 w-full min-w-0 rounded-full bg-cartao px-5 text-sm text-texto shadow-suave"
      />
    </form>
  );
}
