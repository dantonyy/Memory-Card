"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

type Props = {
  atual: string;
  padrao: string;
  opcoes: { valor: string; rotulo: string }[];
  // Página onde o seletor está (a Biblioteca continua sendo o padrão)
  rota?: string;
  // Parâmetros que continuam na URL ao trocar a ordem (ex.: { q: "zelda" })
  mantidos?: Record<string, string | undefined>;
  // Atalho usado pela Biblioteca: o mesmo que mantidos={{ status }}
  status?: string;
  rotulo?: string;
  // Rótulo em cima e campo de vidro, igual aos filtros do catálogo
  empilhado?: boolean;
  // Campo de vidro sem rótulo visível (o rótulo fica só para leitores de tela)
  compacto?: boolean;
};

export function SeletorOrdem({
  atual,
  padrao,
  opcoes,
  rota = "/biblioteca",
  mantidos,
  status,
  rotulo,
  empilhado = false,
  compacto = false,
}: Props) {
  const t = useTranslations("Biblioteca");
  const router = useRouter();

  function trocar(nova: string) {
    const parametros = new URLSearchParams();
    for (const [chave, valor] of Object.entries(mantidos ?? {})) {
      if (valor) parametros.set(chave, valor);
    }
    if (status) parametros.set("status", status);
    if (nova !== padrao) parametros.set("ordem", nova);

    // A página não é mantida: mudou a ordem, volta para a primeira
    const texto = parametros.toString();
    router.replace(texto ? `${rota}?${texto}` : rota, { scroll: false });
  }

  return (
    <label
      className={
        compacto
          ? "block w-full sm:w-[190px]"
          : empilhado
            ? "flex min-w-0 flex-1 basis-[150px] flex-col gap-1.5"
            : "flex items-center gap-2"
      }
    >
      <span
        className={
          compacto
            ? "sr-only"
            : `font-semibold text-texto-suave ${empilhado ? "text-xs" : "text-sm"}`
        }
      >
        {rotulo ?? t("ordenar")}
      </span>
      <select
        value={atual}
        onChange={(evento) => trocar(evento.target.value)}
        className={
          empilhado || compacto
            ? "h-11 w-full min-w-0 rounded-controle border border-luz bg-vidro px-3 text-sm text-texto backdrop-blur-xl focus-visible:ring-2 focus-visible:ring-primaria-clara [&_option]:bg-cartao [&_option]:text-texto"
            : "h-10 rounded-full bg-cartao px-3 text-sm font-semibold text-texto shadow-suave"
        }
      >
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
    </label>
  );
}
