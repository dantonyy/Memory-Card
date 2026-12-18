import type { StatusDaBiblioteca } from "@/lib/biblioteca-lista";

// Cada status tem a sua cara. Só cores do tema, para acompanhar tema claro/escuro e temas futuros.
const ESTILOS: Record<StatusDaBiblioteca, { selo: string; ponto: string }> = {
  // Jogando: violeta cheio, com brilho (o único que "acende")
  PLAYING: {
    selo: "bg-primaria text-fundo ring-2 ring-white/70 shadow-[0_0_16px_rgba(139,92,246,.7)]",
    ponto: "bg-primaria",
  },
  PAUSED: {
    selo: "border border-[rgba(183,156,255,.5)] bg-[rgba(183,156,255,.14)] text-[#D8CBFF]",
    ponto: "bg-primaria-clara",
  },
  WANT_TO_PLAY: {
    selo: "border border-primaria bg-transparent text-primaria-clara",
    ponto: "bg-primaria-clara",
  },
  COMPLETED: { selo: "bg-texto text-fundo", ponto: "bg-texto" },
  DROPPED: {
    selo: "border border-dashed border-white/30 bg-white/5 text-texto-suave",
    ponto: "bg-texto-suave",
  },
  SHELVED: { selo: "bg-white/10 text-[#C9C4E6]", ponto: "bg-texto-suave" },
};

export function SeloDeStatus({
  status,
  rotulo,
}: {
  status: StatusDaBiblioteca;
  rotulo: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${ESTILOS[status].selo}`}
    >
      {rotulo}
    </span>
  );
}

export function PontoDeStatus({ status }: { status: StatusDaBiblioteca }) {
  return (
    <span
      aria-hidden="true"
      className={`size-2.5 shrink-0 rounded-full ring-2 ring-white/70 ${ESTILOS[status].ponto}`}
    />
  );
}
