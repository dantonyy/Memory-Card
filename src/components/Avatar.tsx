import { classeDaBordaDeAvatar } from "@/lib/bordas-de-avatar";

const TAMANHOS = {
  grande: "size-24 rounded-[28px] text-4xl md:size-[116px] md:rounded-[34px] md:text-5xl",
  medio: "size-12 rounded-[14px] text-xl",
  pequeno: "size-10 rounded-xl text-xl",
} as const;

// Foto de perfil em todo o app. Um componente só, para a borda escolhida pela
// pessoa aparecer em qualquer lugar onde a foto aparece.
// Sem foto, mostra a inicial do nome.
export function Avatar({
  image,
  nome,
  borda,
  tamanho = "medio",
}: {
  image: string | null | undefined;
  nome: string;
  // Chave da borda (User.bordaDoAvatar); vazio ou desconhecida = sem borda
  borda?: string | null;
  tamanho?: keyof typeof TAMANHOS;
}) {
  const classes = `${TAMANHOS[tamanho]} ${classeDaBordaDeAvatar(borda)} shrink-0`;

  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" className={`${classes} object-cover`} />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${classes} flex items-center justify-center bg-linear-to-br from-[#8E5BFF] to-[#FF4D9A] font-display text-white`}
    >
      {nome.trim().charAt(0).toUpperCase()}
    </span>
  );
}
