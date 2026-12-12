"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Fileira que rola para o lado. A rodinha do mouse só rola na vertical, então
// aqui transformamos esse movimento em rolagem horizontal.
export function RolagemHorizontal({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  // useRef guarda o elemento da tela para podermos mexer na rolagem dele
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const elemento = lista.current;
    if (!elemento) return;

    function aoGirar(evento: WheelEvent) {
      // Ctrl = zoom; movimento já horizontal (touchpad) o navegador resolve
      if (evento.ctrlKey) return;
      if (Math.abs(evento.deltaX) > Math.abs(evento.deltaY)) return;

      const sobra = elemento!.scrollWidth - elemento!.clientWidth;
      if (sobra <= 0) return;

      // Chegou na ponta: deixa a página continuar rolando normalmente
      const noInicio = elemento!.scrollLeft <= 0;
      const noFim = elemento!.scrollLeft >= sobra - 1;
      if ((evento.deltaY < 0 && noInicio) || (evento.deltaY > 0 && noFim)) return;

      evento.preventDefault();
      elemento!.scrollLeft += evento.deltaY;
    }

    // passive: false é o que permite usar preventDefault no evento da rodinha
    elemento.addEventListener("wheel", aoGirar, { passive: false });
    return () => elemento.removeEventListener("wheel", aoGirar);
  }, []);

  return (
    <ul ref={lista} className={className}>
      {children}
    </ul>
  );
}
