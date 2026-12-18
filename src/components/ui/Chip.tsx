import type { ComponentProps } from "react";

// Filtro ou aba em forma de pílula (canvas Aurora): escolhido = pílula clara com
// brilho; os outros são vidro. O rosa é só da ação principal.
export function Chip({
  selecionado = false,
  className = "",
  type = "button",
  ...resto
}: ComponentProps<"button"> & { selecionado?: boolean }) {
  return (
    <button
      type={type}
      aria-pressed={selecionado}
      className={`inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors md:h-9 ${
        selecionado
          ? "border border-transparent bg-texto text-fundo shadow-[0_0_18px_color-mix(in_srgb,var(--texto)_35%,transparent)]"
          : "vidro text-texto-suave hover:text-texto"
      } ${className}`}
      {...resto}
    />
  );
}
