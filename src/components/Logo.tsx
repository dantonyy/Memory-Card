// Marca do Memory Card: um cartão de memória em forma de balão com um "m".
// Os contatos do cartão só aparecem de 64px para cima; menor que isso, somem.
// O balão usa a cor do tema (text-primaria) e o "m", a cor de texto sobre ela.
type Props = {
  tamanho?: number;
  className?: string;
};

export function Logo({ tamanho = 34, className = "" }: Props) {
  const grande = tamanho >= 64;

  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 96 96"
      aria-hidden="true"
      className={`shrink-0 text-primaria ${className}`}
    >
      <path
        fill="currentColor"
        d="M18 8h44l22 22v36a8 8 0 0 1-8 8H42L22 90V74h-4a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8z"
      />
      {grande &&
        [23, 35, 47].map((x) => (
          <rect key={x} x={x} y="18" width="7" height="13" rx="3" fill="var(--sobre-primaria)" />
        ))}
      <path
        d={
          grande
            ? "M29 63V42m0 7c0-10 17-10 17 0v14m0-14c0-10 17-10 17 0v14"
            : "M27 58V30m0 9c0-13 20-13 20 0v19m0-19c0-13 20-13 20 0v19"
        }
        fill="none"
        stroke="var(--sobre-primaria)"
        strokeWidth={grande ? 7 : 10}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
