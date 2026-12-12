import { classeDaBordaDeAvatar } from "@/lib/bordas-de-avatar";

const TAMANHOS = {
  grande: "size-24 rounded-2xl text-4xl md:size-28",
  medio: "size-12 rounded-xl text-xl",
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
      className={`${classes} flex items-center justify-center bg-primaria font-display font-bold text-sobre-primaria`}
    >
      {nome.trim().charAt(0).toUpperCase()}
    </span>
  );
}
