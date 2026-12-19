import { classesDoBotao } from "./ui/Botao";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { IconePixel, type NomeIcone } from "./IconePixel";

// Bloco "ainda não tem nada": ícone, frase e, se fizer sentido, um botão
export function EstadoVazio({
  icone,
  titulo,
  texto,
  acao,
}: {
  icone: NomeIcone;
  titulo: string;
  texto?: ReactNode;
  acao?: { href: string; rotulo: string };
}) {
  return (
    <div className="flex flex-col items-center gap-2 vidro rounded-[20px] border border-dashed border-luz px-6 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-primaria/20 text-primaria-clara">
        <IconePixel nome={icone} tamanho={26} />
      </span>
      <p className="mt-1 font-display text-xl">{titulo}</p>
      {texto && <p className="max-w-sm text-sm text-texto-suave">{texto}</p>}
      {acao && (
        <Link
          href={acao.href}
          className={classesDoBotao({ variante: "primario", className: "mt-2" })}
        >
          {acao.rotulo}
        </Link>
      )}
    </div>
  );
}
