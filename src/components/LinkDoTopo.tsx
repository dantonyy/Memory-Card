"use client";

import { Link, usePathname } from "@/i18n/navigation";

// Link do menu do topo. É um componente do navegador porque precisa saber em que
// página estamos (usePathname) para se destacar.
export function LinkDoTopo({ href, texto }: { href: string; texto: string }) {
  const caminho = usePathname();
  const ativo = caminho.startsWith(href);

  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className={`flex h-11 items-center px-3 text-sm font-semibold ${
        ativo ? "text-primaria-clara" : "text-texto"
      }`}
    >
      {texto}
    </Link>
  );
}
