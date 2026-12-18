"use client";

import { useRouter } from "@/i18n/navigation";

type Opcao = { valor: string; rotulo: string };

type Props = {
  // Nome do parâmetro na URL (ex.: "genero")
  nome: string;
  // Valor escolhido agora; sem valor, "todos" está marcado
  atual?: string;
  rotulo: string;
  // Texto da primeira opção, a que tira o filtro (ex.: "Todos os gêneros")
  todos: string;
  // Lista simples de opções...
  opcoes?: Opcao[];
  // ...ou opções separadas em grupos com título (<optgroup>)
  grupos?: { rotulo: string; opcoes: Opcao[] }[];
  rota: string;
  // Parâmetros que continuam na URL ao trocar o filtro (busca, ordem...)
  mantidos?: Record<string, string | undefined>;
  // Rótulo em cima e campo na largura toda (usado na lateral do catálogo)
  empilhado?: boolean;
};

export function SeletorFiltro({
  nome,
  atual,
  rotulo,
  todos,
  opcoes,
  grupos,
  rota,
  mantidos,
  empilhado = false,
}: Props) {
  const router = useRouter();

  function trocar(novo: string) {
    const parametros = new URLSearchParams();
    for (const [chave, valor] of Object.entries(mantidos ?? {})) {
      if (valor) parametros.set(chave, valor);
    }
    if (novo) parametros.set(nome, novo);

    // A página não é mantida: mudou o filtro, volta para a primeira
    const texto = parametros.toString();
    router.replace(texto ? `${rota}?${texto}` : rota);
  }

  return (
    <label
      className={
        empilhado
          ? "flex min-w-0 flex-1 basis-[150px] flex-col gap-1.5"
          : "flex items-center gap-2"
      }
    >
      <span
        className={
          empilhado
            ? "text-xs font-semibold text-texto-suave"
            : "text-sm font-semibold text-texto-suave"
        }
      >
        {rotulo}
      </span>
      <select
        value={atual ?? ""}
        onChange={(evento) => trocar(evento.target.value)}
        className={
          empilhado
            ? `h-11 w-full min-w-0 rounded-controle border bg-vidro px-3 text-sm text-texto backdrop-blur-xl focus-visible:ring-2 focus-visible:ring-primaria-clara [&_optgroup]:bg-cartao [&_option]:bg-cartao [&_option]:text-texto ${
                atual ? "border-primaria-clara" : "border-luz"
              }`
            : "h-10 max-w-52 rounded-full bg-cartao px-3 text-sm font-semibold text-texto shadow-suave"
        }
      >
        <option value="">{todos}</option>

        {opcoes?.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}

        {grupos?.map((grupo) => (
          <optgroup key={grupo.rotulo} label={grupo.rotulo}>
            {grupo.opcoes.map((opcao) => (
              <option key={opcao.valor} value={opcao.valor}>
                {opcao.rotulo}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
