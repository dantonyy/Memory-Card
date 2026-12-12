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
};

export function SeletorOrdem({
  atual,
  padrao,
  opcoes,
  rota = "/biblioteca",
  mantidos,
  status,
  rotulo,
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
    <label className="flex items-center gap-2">
      <span className="text-sm font-semibold text-texto-suave">
        {rotulo ?? t("ordenar")}
      </span>
      <select
        value={atual}
        onChange={(evento) => trocar(evento.target.value)}
        className="h-10 rounded-full bg-cartao px-3 text-sm font-semibold text-texto shadow-suave"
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
