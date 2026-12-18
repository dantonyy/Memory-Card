import { getFormatter } from "next-intl/server";

// Anel de nota da marca (guia, seção 5): anel com três estrelas em cima. A cor diz a
// faixa: dourado de 9 para cima, violeta de 7 a 9, cinza abaixo. "nota" vem de 0 a 100.
// Pode passar da borda do cartão (medalhão): quem usa posiciona e deixa o canto livre.
export async function AnelDeNota({
  nota,
  tamanho = 112,
  className = "",
}: {
  nota: number;
  tamanho?: number;
  className?: string;
}) {
  const formato = await getFormatter();
  const valor = nota / 10;
  const cor = valor >= 9 ? "#ffc857" : valor >= 7 ? "#b79cff" : "#8c86a8";
  const texto = formato.number(valor, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const percentual = Math.max(0, Math.min(100, nota));

  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: tamanho, height: tamanho }}
    >
      <div
        aria-hidden="true"
        className="size-full rounded-full"
        style={{
          background: `conic-gradient(${cor} 0 ${percentual}%, rgba(255,255,255,.14) ${percentual}% 100%)`,
          boxShadow: `0 0 28px ${cor}55`,
        }}
      />
      <div
        className="absolute flex items-center justify-center rounded-full font-display text-[#f4f1ff]"
        style={{
          inset: tamanho * 0.0625,
          fontSize: tamanho * 0.32,
          background: "radial-gradient(circle at 30% 25%, #1d1a45, #0b0a1c)",
        }}
      >
        {texto}
      </div>
      <div
        aria-hidden="true"
        className="absolute flex rotate-[14deg] gap-px"
        style={{ top: -tamanho * 0.09, right: -tamanho * 0.05 }}
      >
        {[0, 1, 2].map((i) => (
          <svg
            key={i}
            width={tamanho * 0.11}
            height={tamanho * 0.11}
            viewBox="0 0 24 24"
            fill={cor}
            style={{ filter: `drop-shadow(0 0 6px ${cor})` }}
          >
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
          </svg>
        ))}
      </div>
    </div>
  );
}
